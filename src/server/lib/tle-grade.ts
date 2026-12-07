/**
 * TLE grades from what students do in Momo (the teacher's grading system):
 *
 *   Written Works        20%  Unit Questions (best try of each) + the course
 *                             Reviewer (best try), added up as raw points
 *   Performance Tasks    60%  stars earned in the course's graded games
 *                             (GRADED_GAMES), out of the class's star goal
 *                             (Section.gameStarGoal)
 *   Quarterly Assessment 20%  the Exam, once the teacher has opened it
 *
 * Work not done counts as 0 (an unfinished Unit Questions set, a Reviewer
 * never taken, an Exam missed), so incomplete work lowers the grade. The
 * initial grade is transmuted the DepEd way (60% → 75). TLE is a one-term
 * subject, so this is also the final rating.
 */
import { gamesForCourse, STAR_GAMES_CP, STAR_GAMES_TEL } from "~/lib/games/catalog";
import { examKindOf, EXAM_QUESTION_COUNT } from "~/lib/exam";
import { descriptor, termGrade, type ScoredItem } from "~/server/lib/deped";
import { examIdFor } from "~/server/lib/exam";
import type { Prisma, PrismaClient } from "../../../generated/prisma";

type Db = PrismaClient | Prisma.TransactionClient;

export const DEFAULT_GAME_STAR_GOAL = 60;

/**
 * The games whose stars count toward Performance Tasks. Telecom: only Call
 * Simulator and Speak Up!; Computer Programming: Code Quest and Bug
 * Hunt (the teacher's choice); other courses: all their games. The other games stay open for practice.
 */
export function gradedGames(courseCode: string): string[] {
  const kind = examKindOf(courseCode);
  if (kind === "TEL") return [...STAR_GAMES_TEL];
  // Computer Programming (Grades 9 and 10): Code Quest and Bug Hunt only.
  if (kind === "CP") return [...STAR_GAMES_CP];
  return gamesForCourse(courseCode);
}

export type Part = { score: number; possible: number; percent: number };

export type TleRow = {
  studentId: string;
  /** Unit Questions: sets finished out of sets given, and the points. */
  unitQuestions: Part & { done: number; total: number };
  /** The course Reviewer (Telecom / Programming only). */
  reviewer: (Part & { taken: boolean }) | null;
  /** Written Works: Unit Questions + Reviewer points together. */
  ww: Part | null;
  /** Performance Tasks: game stars out of the class goal (capped at 100%). */
  pt: Part & { stars: number };
  /** Quarterly Assessment: the Exam; null until the teacher opens it. */
  qa: (Part & { taken: boolean }) | null;
  /** Started the Exam and hasn't submitted it yet. */
  examInProgress: boolean;
  /** Weighted percent before transmutation. */
  initial: number | null;
  grade: number | null;
  descriptor: string | null;
};

const pct = (score: number, possible: number) =>
  possible > 0 ? Math.round((score / possible) * 1000) / 10 : 0;
const part = (score: number, possible: number): Part => ({
  score: Math.round(score * 100) / 100,
  possible,
  percent: pct(score, possible),
});

/** A finished try's score (in-progress and voided tries don't count). */
const finished = (a: { status: string; totalScore: number | null; autoScore: number | null }) =>
  a.status !== "IN_PROGRESS" && a.status !== "VOIDED"
    ? (a.totalScore ?? a.autoScore ?? 0)
    : null;

/** TLE grades for the given students of one class. */
export async function tleGradesForSection(
  db: Db,
  sectionId: string,
  studentIds: string[],
): Promise<{ goal: number; hasExam: boolean; rows: Map<string, TleRow> }> {
  const section = await db.section.findUniqueOrThrow({
    where: { id: sectionId },
    select: { gameStarGoal: true, course: { select: { code: true } } },
  });
  const goal = Math.max(1, section.gameStarGoal || DEFAULT_GAME_STAR_GOAL);
  const hasExam = examKindOf(section.course.code) !== null;
  const games = gradedGames(section.course.code);
  const reviewerId = examIdFor(sectionId, "reviewer");
  const examId = examIdFor(sectionId, "exam");

  const [unitSets, sets, stars] = await Promise.all([
    // The class's Unit Questions (published, one per unit).
    db.assessment.findMany({
      where: {
        sectionId,
        unitId: { not: null },
        bankForUnitId: null,
        assignmentId: null,
        publishedAt: { not: null },
        NOT: [{ id: { startsWith: "reviewer-" } }, { id: { startsWith: "summative-" } }, { id: { startsWith: "exam-" } }],
      },
      select: {
        id: true,
        totalPoints: true,
        attempts: {
          where: { studentId: { in: studentIds } },
          select: { studentId: true, status: true, totalScore: true, autoScore: true },
        },
      },
    }),
    hasExam
      ? db.assessment.findMany({
          where: { id: { in: [reviewerId, examId] } },
          select: {
            id: true,
            totalPoints: true,
            publishedAt: true,
            attempts: {
              where: { studentId: { in: studentIds } },
              select: { studentId: true, status: true, totalScore: true, autoScore: true },
            },
          },
        })
      : Promise.resolve([]),
    games.length
      ? db.gameProgress.groupBy({
          by: ["studentId"],
          where: { studentId: { in: studentIds }, game: { in: games } },
          _sum: { stars: true },
        })
      : Promise.resolve([]),
  ]);

  const reviewer = sets.find((s) => s.id === reviewerId);
  const exam = sets.find((s) => s.id === examId);
  // The Reviewer is made the first time anyone opens it; until then it is
  // still a 50-item set nobody has taken.
  const reviewerPossible = reviewer?.totalPoints ?? EXAM_QUESTION_COUNT;
  const examOpen = !!exam?.publishedAt;
  const starsOf = new Map(stars.map((s) => [s.studentId, s._sum.stars ?? 0]));

  const best = (
    attempts: Array<{ studentId: string; status: string; totalScore: number | null; autoScore: number | null }>,
    studentId: string,
  ) => {
    let top: number | null = null;
    for (const a of attempts) {
      if (a.studentId !== studentId) continue;
      const s = finished(a);
      if (s !== null && (top === null || s > top)) top = s;
    }
    return top;
  };

  const rows = new Map<string, TleRow>();
  for (const studentId of studentIds) {
    let uqScore = 0, uqPossible = 0, uqDone = 0;
    for (const set of unitSets) {
      const s = best(set.attempts, studentId);
      uqPossible += set.totalPoints;
      if (s !== null) { uqScore += s; uqDone++; }
    }
    const unitQuestions = { ...part(uqScore, uqPossible), done: uqDone, total: unitSets.length };

    let reviewerPart: TleRow["reviewer"] = null;
    if (hasExam) {
      const s = reviewer ? best(reviewer.attempts, studentId) : null;
      reviewerPart = { ...part(s ?? 0, reviewerPossible), taken: s !== null };
    }

    const wwScore = uqScore + (reviewerPart?.score ?? 0);
    const wwPossible = uqPossible + (reviewerPart?.possible ?? 0);
    const ww = wwPossible > 0 ? part(wwScore, wwPossible) : null;

    const earned = starsOf.get(studentId) ?? 0;
    const pt = { ...part(Math.min(earned, goal), goal), stars: earned };

    let qa: TleRow["qa"] = null;
    const examInProgress = !!exam?.attempts.some((a) => a.studentId === studentId && a.status === "IN_PROGRESS");
    if (exam && examOpen) {
      const inProgress = exam.attempts.some((a) => a.studentId === studentId && a.status === "IN_PROGRESS");
      const s = best(exam.attempts, studentId);
      // Someone still taking it isn't counted as 0 yet.
      if (!(inProgress && s === null)) qa = { ...part(s ?? 0, exam.totalPoints), taken: s !== null };
    }

    const items: ScoredItem[] = [];
    if (ww) items.push({ component: "WW", score: wwScore, possible: wwPossible });
    items.push({ component: "PT", score: Math.min(earned, goal), possible: goal });
    if (qa) items.push({ component: "QA", score: qa.score, possible: qa.possible });

    const weights = { WW: 20, PT: 60, QA: 20 } as const;
    let w = 0, used = 0;
    for (const it of items) { w += (it.score / it.possible) * 100 * weights[it.component]; used += weights[it.component]; }
    const initial = used ? Math.round((w / used) * 100) / 100 : null;
    const grade = termGrade("TLE", items);
    rows.set(studentId, {
      studentId,
      unitQuestions,
      reviewer: reviewerPart,
      ww,
      pt,
      qa,
      examInProgress,
      initial,
      grade,
      descriptor: grade === null ? null : descriptor(grade),
    });
  }
  return { goal, hasExam, rows };
}
