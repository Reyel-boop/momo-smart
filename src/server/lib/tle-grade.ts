/**
 * TLE grades from what students do in Momo (the teacher's grading system):
 *
 *   Written Works        20%  Unit Questions (best try of each) + the course
 *                             Reviewer (best try), added up as raw points
 *   Performance Tasks    60%  stars earned in the course's graded games
 *                             (GRADED_GAMES), out of the class's star goal
 *                             (Section.gameStarGoal)
 *   Exams                20%  the Exam, once the teacher has opened it
 *
 * Plus the teacher's class record (ManualItem/ManualScore), each column in
 * its own component. Work not done counts as 0 (an unfinished Unit Questions set, a Reviewer
 * never taken, an Exam missed), so incomplete work lowers the grade. The
 * initial grade is transmuted with DO 015 s. 2026's table (70% → 75). TLE has
 * three terms like every subject: Momo's online work (Unit Questions,
 * Reviewer, Exam, game stars) counts in Term 1; Terms 2 and 3 use the
 * teacher's class record columns for that term.
 */
import {
  gamesForCourse,
  STAR_GAMES_CP,
  STAR_GAMES_TEL,
} from "~/lib/games/catalog";
import { examKindOf, EXAM_QUESTION_COUNT } from "~/lib/exam";
import {
  descriptor,
  termGrade,
  type ScoredItem,
  componentPercent,
  countsInGrade,
  examPartOf,
  initialGrade,
  isFrozenSection,
} from "~/server/lib/deped";
import { examIdFor } from "~/server/lib/exam";
import type { Prisma, PrismaClient } from "../../../generated/prisma";

/**
 * Scores the teacher typed in the class record over Momo's own columns,
 * as a lookup: typed(studentId, columnId) → the score, or undefined.
 */
export async function loadTyped(
  db: Pick<PrismaClient, "scoreOverride">,
  sectionId: string,
  studentIds: string[],
) {
  const rows = await db.scoreOverride.findMany({
    where: { sectionId, studentId: { in: studentIds } },
    select: { studentId: true, columnId: true, score: true },
  });
  const map = new Map(
    rows.map((r) => [`${r.studentId}|${r.columnId}`, r.score]),
  );
  return (studentId: string, columnId: string) =>
    map.get(`${studentId}|${columnId}`);
}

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
  /** Exams: the Exam; null until the teacher opens it. */
  qa: (Part & { taken: boolean }) | null;
  /** Started the Exam and hasn't submitted it yet. */
  examInProgress: boolean;
  /** The teacher's hand-kept scores (class record), already inside ww/pt/qa. */
  manual: Record<"WW" | "PT" | "QA", { score: number; possible: number }>;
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
const finished = (a: {
  status: string;
  totalScore: number | null;
  autoScore: number | null;
}) =>
  a.status !== "IN_PROGRESS" && a.status !== "VOIDED"
    ? (a.totalScore ?? a.autoScore ?? 0)
    : null;

/** TLE grades for the given students of one class. */
export async function tleGradesForSection(
  db: Db,
  sectionId: string,
  studentIds: string[],
  term: 1 | 2 | 3 = 1,
): Promise<{ goal: number; hasExam: boolean; rows: Map<string, TleRow> }> {
  const section = await db.section.findUniqueOrThrow({
    where: { id: sectionId },
    select: {
      gameStarGoal: true,
      gradeSource: true,
      gradingTerm: true,
      code: true,
      course: { select: { code: true } },
      term: { select: { startDate: true, endDate: true } },
    },
  });
  const goal = Math.max(1, section.gameStarGoal || DEFAULT_GAME_STAR_GOAL);
  // "Input grades manually": only the teacher's typed grades count.
  // Momo's online work counts in the class's term (Term 1 unless the admin
  // set the class to one term); other terms use only the class record.
  const classTerm = section.gradingTerm;
  const outside = classTerm !== null && term !== classTerm;
  const manualOnly =
    section.gradeSource === "MANUAL" || term !== (classTerm ?? 1);
  const hasExam = !manualOnly && examKindOf(section.course.code) !== null;
  const games = manualOnly ? [] : gradedGames(section.course.code);
  const reviewerId = examIdFor(sectionId, "reviewer");
  const examId = examIdFor(sectionId, "exam");

  const typed = await loadTyped(db, sectionId, studentIds);
  const [unitSets, sets, stars, manualItems] = await Promise.all([
    // The class's Unit Questions (published, one per unit).
    db.assessment.findMany({
      where: {
        sectionId: manualOnly ? "-" : sectionId,
        unitId: { not: null },
        bankForUnitId: null,
        assignmentId: null,
        publishedAt: { not: null },
        NOT: [
          { id: { startsWith: "reviewer-" } },
          { id: { startsWith: "summative-" } },
          { id: { startsWith: "exam-" } },
        ],
      },
      select: {
        id: true,
        totalPoints: true,
        attempts: {
          where: { studentId: { in: studentIds } },
          select: {
            studentId: true,
            status: true,
            totalScore: true,
            autoScore: true,
          },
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
              select: {
                studentId: true,
                status: true,
                totalScore: true,
                autoScore: true,
              },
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
    // The teacher's class record (hand-kept score columns).
    db.manualItem.findMany({
      // A one-term class: all its columns are in that term.
      where: outside
        ? { sectionId: "-" }
        : classTerm !== null
          ? { sectionId }
          : { sectionId, term },
      select: {
        title: true,
        createdAt: true,
        component: true,
        maxPoints: true,
        scores: {
          where: { studentId: { in: studentIds } },
          select: { studentId: true, score: true },
        },
      },
    }),
  ]);

  const reviewer = sets.find((s) => s.id === reviewerId);
  const exam = sets.find((s) => s.id === examId);
  // The Reviewer is made the first time anyone opens it; until then it is
  // still a 50-item set nobody has taken.
  const reviewerPossible = reviewer?.totalPoints ?? EXAM_QUESTION_COUNT;
  const examOpen = !!exam?.publishedAt;
  const starsOf = new Map(stars.map((s) => [s.studentId, s._sum.stars ?? 0]));

  const best = (
    attempts: Array<{
      studentId: string;
      status: string;
      totalScore: number | null;
      autoScore: number | null;
    }>,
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
    let uqScore = 0,
      uqPossible = 0,
      uqDone = 0;
    for (const set of unitSets) {
      const s = typed(studentId, set.id) ?? best(set.attempts, studentId);
      uqPossible += set.totalPoints;
      if (s !== null) {
        uqScore += s;
        uqDone++;
      }
    }
    const unitQuestions = {
      ...part(uqScore, uqPossible),
      done: uqDone,
      total: unitSets.length,
    };

    let reviewerPart: TleRow["reviewer"] = null;
    if (hasExam) {
      const s =
        typed(studentId, "reviewer") ??
        (reviewer ? best(reviewer.attempts, studentId) : null);
      reviewerPart = { ...part(s ?? 0, reviewerPossible), taken: s !== null };
    }

    // Class record: only columns with a score entered for this learner count
    // (blank = not checked yet; the teacher types 0 for work not done).
    const manual = {
      WW: { score: 0, possible: 0 },
      PT: { score: 0, possible: 0 },
      QA: { score: 0, possible: 0 },
    };
    for (const item of manualItems) {
      const mine = item.scores.find((x) => x.studentId === studentId);
      const c = item.component as keyof typeof manual;
      if (!mine || !manual[c]) continue;
      // Summative Tests in a skipped term show but don't count.
      if (!countsInGrade(item.title, term, isFrozenSection(section.code)))
        continue;
      manual[c].score += mine.score;
      manual[c].possible += item.maxPoints;
    }

    const wwScore = uqScore + (reviewerPart?.score ?? 0) + manual.WW.score;
    const wwPossible =
      uqPossible + (reviewerPart?.possible ?? 0) + manual.WW.possible;
    const ww = wwPossible > 0 ? part(wwScore, wwPossible) : null;

    const earned = starsOf.get(studentId) ?? 0;
    const ptScore =
      (manualOnly ? 0 : Math.min(typed(studentId, "stars") ?? earned, goal)) +
      manual.PT.score;
    const ptPossible = (manualOnly ? 0 : goal) + manual.PT.possible;
    const pt = { ...part(ptScore, ptPossible), stars: earned };

    let qa: TleRow["qa"] = null;
    const examInProgress = !!exam?.attempts.some(
      (a) => a.studentId === studentId && a.status === "IN_PROGRESS",
    );
    if (exam && examOpen) {
      const inProgress = exam.attempts.some(
        (a) => a.studentId === studentId && a.status === "IN_PROGRESS",
      );
      const s = typed(studentId, "exam") ?? best(exam.attempts, studentId);
      // Someone still taking it isn't counted as 0 yet.
      if (!(inProgress && s === null))
        qa = { ...part(s ?? 0, exam.totalPoints), taken: s !== null };
    }
    if (manual.QA.possible > 0) {
      qa = qa
        ? {
            ...part(
              qa.score + manual.QA.score,
              qa.possible + manual.QA.possible,
            ),
            taken: qa.taken,
          }
        : { ...part(manual.QA.score, manual.QA.possible), taken: true };
    }

    const items: ScoredItem[] = [];
    if (ww)
      items.push({ component: "WW", score: wwScore, possible: wwPossible });
    if (ptPossible > 0)
      items.push({ component: "PT", score: ptScore, possible: ptPossible });
    // Exams by part (30% 1st Summative, 30% 2nd, 40% Term Exam), except
    // in the 4 kept sections.
    const frozen = isFrozenSection(section.code);
    const examParts: ScoredItem[] = [];
    if (qa && !frozen) {
      const online = qa.possible - manual.QA.possible;
      if (online > 0)
        examParts.push({
          component: "QA",
          score: qa.score - manual.QA.score,
          possible: online,
          exam: "TE",
        });
      for (const item of manualItems) {
        if (item.component !== "QA") continue;
        const mine = item.scores.find((x) => x.studentId === studentId);
        if (!mine || !countsInGrade(item.title, term, frozen)) continue;
        examParts.push({
          component: "QA",
          score: mine.score,
          possible: item.maxPoints,
          exam: examPartOf(item.title),
        });
      }
    }
    if (examParts.length > 0) {
      items.push(...examParts);
      const ps = componentPercent(examParts);
      if (qa && ps !== null)
        qa = { ...qa, percent: Math.round(ps * 100) / 100 };
    } else if (qa)
      items.push({ component: "QA", score: qa.score, possible: qa.possible });

    const ig = initialGrade("TLE", items);
    const initial = ig === null ? null : Math.round(ig * 100) / 100;
    // A grade the teacher typed in the class record wins.
    const grade = typed(studentId, `grade:${term}`) ?? termGrade("TLE", items);
    rows.set(studentId, {
      studentId,
      unitQuestions,
      reviewer: reviewerPart,
      ww,
      pt,
      qa,
      examInProgress,
      manual,
      initial,
      grade,
      descriptor: grade === null ? null : descriptor(grade),
    });
  }
  return { goal, hasExam, rows };
}
