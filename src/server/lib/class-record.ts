/**
 * The DepEd class record for one class and term: every scored item in its
 * component (Written Works, Performance Tasks, Exams), each learner's
 * scores, the totals, Percentage Score (PS), Weighted Score (WS), Initial
 * Grade and the transmuted Term Grade.
 *
 * It counts work the same way the grades do: TLE from tleGradesForSection
 * (Unit Questions, Reviewer, game stars, Exam, class record), other subjects
 * like the report card (released assignments, the course Exam, class record).
 */
import { examKindOf } from "~/lib/exam";
import { readInfo, recordName } from "~/lib/learner-info";
import {
  componentOf,
  isSingleTerm,
  learningAreaOf,
  termGrade,
  termOf,
  MAPEH_PARTS,
  type MapehPart,
  WEIGHTS,
  type LearningArea,
  type ScoredItem,
  componentPercent,
  countsInGrade,
  EXAM_PARTS,
  EXAM_WEIGHTS,
  examPartOf,
  type ExamPart,
  isFrozenSection,
} from "~/server/lib/deped";
import { examIdFor, SAMPLE_LRN_PREFIX } from "~/server/lib/exam";
import { loadTyped, tleGradesForSection } from "~/server/lib/tle-grade";
import type { Prisma, PrismaClient } from "../../../generated/prisma";

type Db = PrismaClient | Prisma.TransactionClient;
export type Comp = "WW" | "PT" | "QA";
const COMPS: Comp[] = ["WW", "PT", "QA"];

/** manual: the teacher's own column (typed in the class record). */
export type RecordColumn = {
  id: string;
  title: string;
  possible: number;
  manual?: boolean;
  /** Shown but not counted in the grade (Summative Tests in a skipped term). */
  skip?: boolean;
  /** A Summative Test column not made yet (made on its first score; 25 items in JHS, 30 in SHS unless changed). */
  placeholder?: boolean;
};

/** DO 015: the Exams component has the Summative Tests and the Term Exam. */
export const SUMMATIVE_TESTS = ["Summative Test 1", "Summative Test 2"];
export const TERM_EXAM = "Term Exam";
export type RecordLearner = {
  id: string;
  name: string;
  lrn: string;
  sex: string | null;
  /** Score per column id; null = blank (not counted). */
  cells: Record<string, number | null>;
  /** Columns where the teacher typed over Momo's score. */
  typed: string[];
  /** The grade from the scores, and whether the teacher typed the grade. */
  gradeComputed?: number | null;
  gradeTyped?: boolean;
  totals: Record<
    Comp,
    { score: number; possible: number; ps: number | null; ws: number | null }
  >;
  initial: number | null;
  grade: number | null;
  /** Exams by part (WS ST1 / WS ST2 / WS TE), when the section splits them. */
  exam?: Record<ExamPart, { ps: number | null; ws: number | null }>;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

const finished = (a: {
  status: string;
  totalScore: number | null;
  autoScore: number | null;
}) =>
  a.status !== "IN_PROGRESS" && a.status !== "VOIDED"
    ? (a.totalScore ?? a.autoScore ?? 0)
    : null;

function bestOf(
  attempts: Array<{
    studentId: string;
    status: string;
    totalScore: number | null;
    autoScore: number | null;
  }>,
  studentId: string,
) {
  let top: number | null = null;
  for (const a of attempts) {
    if (a.studentId !== studentId) continue;
    const s = finished(a);
    if (s !== null && (top === null || s > top)) top = s;
  }
  return top;
}

/** PS, WS, initial and transmuted grade from per-component raw totals. */
function finish(
  area: LearningArea | null,
  raw: Record<Comp, { score: number; possible: number }>,
  /** Exams scored by part (1st/2nd Summative, Term Exam), when split. */
  examItems: ScoredItem[] = [],
): Pick<RecordLearner, "totals" | "initial" | "grade" | "exam"> {
  const weights = WEIGHTS[area ?? "ENG"];
  let sum = 0;
  let used = 0;
  const items: ScoredItem[] = [];
  const totals = {} as RecordLearner["totals"];
  const split = examItems.length > 0;
  const exam = split
    ? Object.fromEntries(
        EXAM_PARTS.map((p) => {
          const ps = componentPercent(examItems.filter((i) => i.exam === p));
          return [
            p,
            {
              ps: ps === null ? null : round2(ps),
              ws: ps === null ? null : round2((ps * EXAM_WEIGHTS[p]) / 100),
            },
          ];
        }),
      )
    : undefined;
  for (const c of COMPS) {
    const { score, possible } = raw[c];
    if (c === "QA" && split) {
      const ps = componentPercent(examItems);
      if (ps === null) {
        totals[c] = { score: 0, possible: 0, ps: null, ws: null };
        continue;
      }
      totals[c] = {
        score: round2(score),
        possible,
        ps: round2(ps),
        ws: round2((ps * weights[c]) / 100),
      };
      sum += ps * weights[c];
      used += weights[c];
      items.push(...examItems);
      continue;
    }
    if (possible > 0) {
      const ps = (score / possible) * 100;
      totals[c] = {
        score: round2(score),
        possible,
        ps: round2(ps),
        ws: round2((ps * weights[c]) / 100),
      };
      sum += ps * weights[c];
      used += weights[c];
      items.push({ component: c, score, possible });
    } else {
      totals[c] = { score: 0, possible: 0, ps: null, ws: null };
    }
  }
  return {
    totals,
    initial: used ? round2(sum / used) : null,
    grade: termGrade(area, items),
    exam: exam as RecordLearner["exam"],
  };
}

export async function classRecord(
  db: Db,
  sectionId: string,
  term: 1 | 2 | 3,
  /** A MAPEH part (Music, Arts, PE, Health): only its own columns. */
  part: MapehPart | null = null,
): Promise<ClassRecordData> {
  return classRecordOf(db, sectionId, term, part);
}

async function classRecordOf(
  db: Db,
  sectionId: string,
  term: 1 | 2 | 3,
  part: MapehPart | null,
) {
  const section = await db.section.findUniqueOrThrow({
    where: { id: sectionId },
    select: {
      id: true,
      code: true,
      gradeSource: true,
      gradingTerm: true,
      course: {
        select: {
          code: true,
          name: true,
          department: { select: { code: true } },
        },
      },
      term: { select: { startDate: true, endDate: true, schoolYear: true } },
      teacher: { select: { user: { select: { name: true, title: true } } } },
      school: {
        select: {
          name: true,
          depedId: true,
          region: true,
          division: true,
          district: true,
        },
      },
    },
  });
  const area = learningAreaOf(section.course);
  // Summative Tests: 25 items in junior high, 30 in senior high (Grade 11–12).
  const shs = /(?:^|[^0-9])(11|12)(?![0-9])/.test(section.course.code);
  const summativeItems = shs ? 30 : 25;
  // The 4 kept sections stay on the old Summative rule (see isFrozenSection).
  const frozen = isFrozenSection(section.code);
  // A class set to one term (teachers switch sections each term) has only
  // that term; everything in it counts there.
  const singleTerm = isSingleTerm(area) || section.gradingTerm !== null;
  const t = (section.gradingTerm ?? (singleTerm ? 1 : term)) as 1 | 2 | 3;

  const enrollments = await db.enrollment.findMany({
    // Sample students (LRN 999…) test the app; they stay off the record.
    where: {
      sectionId,
      status: "ACTIVE",
      NOT: { student: { studentNumber: { startsWith: SAMPLE_LRN_PREFIX } } },
    },
    orderBy: { student: { user: { name: "asc" } } },
    select: {
      student: {
        select: {
          id: true,
          studentNumber: true,
          sex: true,
          info: true,
          user: { select: { name: true } },
        },
      },
    },
  });
  const students = enrollments.map((e) => e.student);
  const ids = students.map((s) => s.id);

  const columns: Record<Comp, RecordColumn[]> = { WW: [], PT: [], QA: [] };
  const cell = new Map<string, Record<string, number | null>>(
    ids.map((id) => [id, {}]),
  );
  // A score the teacher typed over Momo's replaces it.
  const typed = await loadTyped(db, sectionId, ids);
  const typedCols = new Map<string, string[]>(ids.map((id) => [id, []]));
  const put = (studentId: string, col: string, v: number | null) => {
    const t = typed(studentId, col);
    if (t !== undefined) typedCols.get(studentId)!.push(col);
    cell.get(studentId)![col] = t ?? v;
  };

  // The teacher's class record (hand-typed scores) in this term.
  const manual = await db.manualItem.findMany({
    where: { sectionId, part, ...(singleTerm ? {} : { term: t }) },
    orderBy: { createdAt: "asc" },
    select: {
      createdAt: true,
      id: true,
      title: true,
      component: true,
      maxPoints: true,
      scores: { select: { studentId: true, score: true } },
    },
  });

  let learners: RecordLearner[];
  // A MAPEH part uses only the teacher's own columns for that part.
  const manualOnly = section.gradeSource === "MANUAL" || part !== null;
  const gradeKey = part ? `grade:${t}:${part}` : `grade:${t}`;

  // Raw totals from the cells (blank = not counted).
  const rawOf = (cells: Record<string, number | null>) => {
    const raw = {
      WW: { score: 0, possible: 0 },
      PT: { score: 0, possible: 0 },
      QA: { score: 0, possible: 0 },
    };
    for (const c of COMPS) {
      for (const col of columns[c]) {
        const v = cells[col.id];
        if (v === null || v === undefined || col.skip) continue;
        raw[c].score += v;
        raw[c].possible += col.possible;
      }
    }
    return raw;
  };
  // Exams by part (30% / 30% / 40%); the 4 kept sections stay on one total.
  const examOf = (cells: Record<string, number | null>): ScoredItem[] => {
    if (frozen) return [];
    const out: ScoredItem[] = [];
    for (const col of columns.QA) {
      const v = cells[col.id];
      if (v === null || v === undefined || col.skip) continue;
      out.push({
        component: "QA",
        score: v,
        possible: col.possible,
        exam: examPartOf(col.title),
      });
    }
    return out;
  };

  if (manualOnly) {
    // "Input grades manually": only the teacher's own columns.
    for (const m of manual) {
      columns[m.component as Comp]?.push({
        id: m.id,
        title: m.title,
        possible: m.maxPoints,
        manual: true,
        skip: !countsInGrade(m.title, t, frozen),
      });
      for (const id of ids)
        put(id, m.id, m.scores.find((x) => x.studentId === id)?.score ?? null);
    }
    learners = students.map((s) => {
      const cells = cell.get(s.id)!;
      return {
        id: s.id,
        name: s.user.name ?? s.studentNumber,
        lrn: s.studentNumber,
        sex: s.sex,
        cells,
        typed: [],
        ...finish(area, rawOf(cells), examOf(cells)),
      };
    });
  } else if (area === "TLE") {
    // Same sources as the TLE grade (Momo's online work is in Term 1).
    const online = t === (section.gradingTerm ?? 1);
    const unitSets = await db.assessment.findMany({
      where: {
        sectionId: online ? sectionId : "-",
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
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        title: true,
        totalPoints: true,
        attempts: {
          where: { studentId: { in: ids } },
          select: {
            studentId: true,
            status: true,
            totalScore: true,
            autoScore: true,
          },
        },
      },
    });
    unitSets.forEach((set, i) => {
      columns.WW.push({
        id: set.id,
        title: `UQ ${i + 1}`,
        possible: set.totalPoints,
      });
      for (const id of ids) put(id, set.id, bestOf(set.attempts, id));
    });
    const tle = await tleGradesForSection(db, sectionId, ids, t);
    if (tle.hasExam && online) {
      const [reviewer, exam] = await Promise.all(
        (["reviewer", "exam"] as const).map((k) =>
          db.assessment.findUnique({
            where: { id: examIdFor(sectionId, k) },
            select: {
              id: true,
              totalPoints: true,
              publishedAt: true,
              attempts: {
                where: { studentId: { in: ids } },
                select: {
                  studentId: true,
                  status: true,
                  totalScore: true,
                  autoScore: true,
                },
              },
            },
          }),
        ),
      );
      const rp = reviewer?.totalPoints ?? 50;
      columns.WW.push({ id: "reviewer", title: "Reviewer", possible: rp });
      for (const id of ids)
        put(id, "reviewer", reviewer ? bestOf(reviewer.attempts, id) : null);
      if (exam?.publishedAt) {
        columns.QA.push({
          id: "exam",
          title: "Exam",
          possible: exam.totalPoints,
        });
        for (const id of ids) put(id, "exam", bestOf(exam.attempts, id));
      }
    }
    if (online && section.gradeSource !== "MANUAL") {
      columns.PT.push({ id: "stars", title: "Game stars", possible: tle.goal });
      for (const id of ids)
        put(id, "stars", Math.min(tle.rows.get(id)?.pt.stars ?? 0, tle.goal));
    }
    for (const m of manual) {
      columns[m.component as Comp]?.push({
        id: m.id,
        title: m.title,
        possible: m.maxPoints,
        manual: true,
        skip: !countsInGrade(m.title, t, frozen),
      });
      for (const id of ids)
        put(id, m.id, m.scores.find((x) => x.studentId === id)?.score ?? null);
    }
    learners = students.map((s) => {
      const r = tle.rows.get(s.id);
      const raw = {
        WW: { score: r?.ww?.score ?? 0, possible: r?.ww?.possible ?? 0 },
        PT: { score: r?.pt.score ?? 0, possible: r?.pt.possible ?? 0 },
        QA: { score: r?.qa?.score ?? 0, possible: r?.qa?.possible ?? 0 },
      };
      return {
        id: s.id,
        name: s.user.name ?? s.studentNumber,
        lrn: s.studentNumber,
        sex: s.sex,
        cells: cell.get(s.id)!,
        typed: typedCols.get(s.id)!,
        ...finish(area, raw, examOf(cell.get(s.id)!)),
      };
    });
  } else {
    // Like the report card: released assignments, the course Exam, class record.
    const { startDate, endDate } = section.term;
    const assignments = await db.assignment.findMany({
      where: {
        sectionId,
        publishedAt: { not: null },
        pointsPossible: { gt: 0 },
      },
      orderBy: { dueAt: "asc" },
      select: {
        id: true,
        title: true,
        type: true,
        pointsPossible: true,
        dueAt: true,
        category: { select: { name: true } },
        submissions: {
          where: { studentId: { in: ids } },
          select: {
            studentId: true,
            status: true,
            grade: { select: { score: true, status: true } },
          },
        },
      },
    });
    for (const a of assignments) {
      if (
        section.gradingTerm === null &&
        termOf(a.dueAt, startDate, endDate) !== t
      )
        continue;
      columns[componentOf(a)].push({
        id: a.id,
        title: a.title,
        possible: a.pointsPossible,
      });
      for (const id of ids) {
        const sub = a.submissions.find((x) => x.studentId === id);
        let v: number | null = null;
        if (sub?.status === "MISSING") v = 0;
        else if (
          sub?.status !== "EXCUSED" &&
          sub?.grade?.status === "RELEASED" &&
          sub.grade.score !== null
        )
          v = sub.grade.score;
        put(id, a.id, v);
      }
    }
    if (examKindOf(section.course.code)) {
      const exam = await db.assessment.findUnique({
        where: { id: examIdFor(sectionId, "exam") },
        select: {
          totalPoints: true,
          publishedAt: true,
          attempts: {
            where: { studentId: { in: ids } },
            select: {
              studentId: true,
              status: true,
              totalScore: true,
              autoScore: true,
              submittedAt: true,
            },
          },
        },
      });
      if (exam?.publishedAt && exam.totalPoints > 0) {
        let any = false;
        const values = new Map<string, number | null>();
        for (const id of ids) {
          const mine = exam.attempts.filter((a) => a.studentId === id);
          const best = bestOf(mine, id);
          const taking = mine.some((a) => a.status === "IN_PROGRESS");
          const when =
            mine.find((a) => a.submittedAt)?.submittedAt ?? exam.publishedAt;
          if (
            (section.gradingTerm === null &&
              termOf(when, startDate, endDate) !== t) ||
            (best === null && taking)
          ) {
            values.set(id, null);
            continue;
          }
          any = true;
          values.set(id, best ?? 0);
        }
        if (any) {
          columns.QA.push({
            id: "exam",
            title: "Exam",
            possible: exam.totalPoints,
          });
          for (const id of ids) put(id, "exam", values.get(id) ?? null);
        }
      }
    }
    for (const m of manual) {
      columns[m.component as Comp]?.push({
        id: m.id,
        title: m.title,
        possible: m.maxPoints,
        manual: true,
        skip: !countsInGrade(m.title, t, frozen),
      });
      for (const id of ids)
        put(id, m.id, m.scores.find((x) => x.studentId === id)?.score ?? null);
    }
    learners = students.map((s) => {
      const cells = cell.get(s.id)!;
      const raw = rawOf(cells);
      return {
        id: s.id,
        name: s.user.name ?? s.studentNumber,
        lrn: s.studentNumber,
        sex: s.sex,
        cells,
        typed: typedCols.get(s.id)!,
        ...finish(area, raw, examOf(cells)),
      };
    });
  }

  // A term grade the teacher typed ("grade:<term>") replaces the computed one.
  // MAPEH: when its parts have grades, the MAPEH grade is their average.
  const partGrades = new Map<
    string,
    Array<{ part: MapehPart; grade: number }>
  >();
  if (area === "MAPEH" && part === null) {
    for (const p of MAPEH_PARTS) {
      const r = await classRecordOf(db, sectionId, term, p.id);
      for (const l of r.learners)
        if (l.grade !== null) {
          const list = partGrades.get(l.id) ?? [];
          list.push({ part: p.id, grade: l.grade });
          partGrades.set(l.id, list);
        }
    }
    for (const l of learners) {
      const list = partGrades.get(l.id);
      if (list?.length)
        l.grade = Math.round(
          list.reduce((a, b) => a + b.grade, 0) / list.length,
        );
    }
  }

  for (const l of learners) {
    const g = typed(l.id, gradeKey);
    l.gradeComputed = l.grade;
    if (g !== undefined) {
      l.grade = g;
      l.gradeTyped = true;
    }
  }

  // Every term's Exams: 1st and 2nd Summative Test (25 items JHS, 30 SHS)
  // and the Term Exam (50 items JHS, 60 SHS), in that order.
  for (const title of SUMMATIVE_TESTS) {
    if (
      !columns.QA.some(
        (c) => c.manual && c.title.toLowerCase() === title.toLowerCase(),
      )
    ) {
      columns.QA.push({
        id: `new:${title}`,
        title,
        possible: summativeItems,
        manual: true,
        placeholder: true,
        skip: !countsInGrade(title, t, frozen),
      });
    }
  }
  const isExam = (title: string) =>
    /^(term |termly )?exam$/i.test(title.trim());
  if (!frozen && !columns.QA.some((c) => isExam(c.title)))
    columns.QA.push({
      id: `new:${TERM_EXAM}`,
      title: TERM_EXAM,
      possible: shs ? 60 : 50,
      manual: true,
      placeholder: true,
    });
  const rank = (c: RecordColumn) => {
    const i = SUMMATIVE_TESTS.findIndex(
      (x) => x.toLowerCase() === c.title.toLowerCase(),
    );
    if (c.manual && i >= 0) return i;
    return isExam(c.title) ? 2 : 9;
  };
  columns.QA.sort((a, b) => rank(a) - rank(b));

  // "LastName, Firstname, M." in alphabetical order by last name.
  const named = new Map(
    students.map((s) => [
      s.id,
      recordName(readInfo(s.info), s.user.name ?? s.studentNumber),
    ]),
  );
  for (const l of learners) l.name = named.get(l.id)?.name ?? l.name;
  learners.sort((a, b) =>
    (named.get(a.id)?.sortKey ?? a.name).localeCompare(
      named.get(b.id)?.sortKey ?? b.name,
    ),
  );

  const teacher = section.teacher.user;
  // "LAST, FIRST MIDDLE" for DepEd forms when the SF1 details are known.
  const formal = new Map(
    students.map((s) => {
      const i = readInfo(s.info);
      return [
        s.id,
        i.lastName
          ? `${i.lastName.toUpperCase()}, ${[i.firstName, i.extName].filter(Boolean).join(" ")}${i.middleName ? ` ${i.middleName}` : ""}`
          : (s.user.name ?? s.studentNumber),
      ];
    }),
  );
  // Learners taken off this class (transferred out or dropped).
  const gone = await db.enrollment.findMany({
    where: { sectionId, status: { in: ["DROPPED", "WITHDRAWN"] } },
    select: {
      status: true,
      student: {
        select: {
          id: true,
          studentNumber: true,
          info: true,
          user: { select: { name: true } },
        },
      },
    },
  });
  const removed = gone
    .map((e) => ({
      id: e.student.id,
      status: e.status === "WITHDRAWN" ? "Transferred" : "Dropped",
      ...recordName(
        readInfo(e.student.info),
        e.student.user.name ?? e.student.studentNumber,
      ),
    }))
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .map(({ id, status, name }) => ({ id, status, name }));
  return {
    removed,
    formalNames: Object.fromEntries(formal),
    school: section.school,
    schoolYear: section.term.schoolYear,
    section: section.code,
    course: section.course.name,
    gradeLevel:
      /(?:^|[^0-9])(7|8|9|10|11|12)(?![0-9])/.exec(
        `${section.course.code} ${section.course.name}`,
      )?.[1] ?? "",
    /** Exams split into 1st/2nd Summative and Term Exam (not the 4 kept sections). */
    examSplit: !frozen,
    teacher: [teacher.title, teacher.name].filter(Boolean).join(" "),
    area,
    singleTerm,
    term: t,
    part,
    gradeKey,
    /** MAPEH: which parts each learner has a grade in (for the note). */
    mapehParts: area === "MAPEH" && part === null,
    /** The school term today falls in. */
    currentTerm: termOf(
      new Date(),
      section.term.startDate,
      section.term.endDate,
    ),
    source: manualOnly ? ("MANUAL" as const) : ("ONLINE" as const),
    weights: WEIGHTS[area ?? "ENG"],
    columns,
    learners,
  };
}

/** The record without the empty Summative Test columns (for files). */
export function withoutPlaceholders<
  T extends { columns: Record<Comp, RecordColumn[]> },
>(r: T): T {
  return {
    ...r,
    columns: {
      WW: r.columns.WW.filter((c) => !c.placeholder),
      PT: r.columns.PT.filter((c) => !c.placeholder),
      QA: r.columns.QA.filter((c) => !c.placeholder),
    },
  };
}

export type ClassRecordData = Awaited<ReturnType<typeof classRecordOf>>;
