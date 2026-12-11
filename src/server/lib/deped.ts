/**
 * DepEd grading for the Learner's Progress Report Card (SF9), following
 * DepEd Order No. 015, s. 2026 (Revised Guidelines on Classroom Assessment,
 * Grading System, and Awards and Recognition), which replaced DO 8, s. 2015
 * from SY 2026–2027: each term's grade is the weighted Written Works,
 * Performance Tasks and Exams scores (Table 9), transmuted with the Adjusted
 * Transmutation Table for SY 2026–2027 (Annex D, Table 4: 70% → 75).
 *
 * From SY 2027–2028 the order switches to zero-based grading (no
 * transmutation; the initial grade is the term grade, 75 to pass).
 */

export type LearningArea =
  "FIL" | "ENG" | "MATH" | "SCI" | "AP" | "ESP" | "TLE" | "MAPEH";

/** Junior High School learning areas in report-card order. */
export const LEARNING_AREAS: Array<{
  id: LearningArea;
  name: string;
  short: string;
}> = [
  { id: "FIL", name: "Filipino", short: "Filipino" },
  { id: "ENG", name: "English", short: "English" },
  { id: "MATH", name: "Mathematics", short: "Math" },
  { id: "SCI", name: "Science", short: "Science" },
  { id: "AP", name: "Araling Panlipunan (AP)", short: "AP" },
  { id: "ESP", name: "Values Education (VE)", short: "VE" },
  {
    id: "TLE",
    name: "Technology and Livelihood Education (TLE)",
    short: "TLE",
  },
  { id: "MAPEH", name: "MAPEH", short: "MAPEH" },
];

type Component = "WW" | "PT" | "QA";

/**
 * Component weights per learning area, DO 015 s. 2026 Table 9 (Key Stages
 * 2–3, which includes Grades 7–10). "QA" is the order's Exams (EXs)
 * component: Summative Tests and the Term Exam.
 */
export const WEIGHTS: Record<LearningArea, Record<Component, number>> = {
  FIL: { WW: 20, PT: 50, QA: 30 },
  ENG: { WW: 20, PT: 50, QA: 30 },
  AP: { WW: 20, PT: 50, QA: 30 },
  ESP: { WW: 20, PT: 50, QA: 30 },
  MATH: { WW: 20, PT: 50, QA: 30 },
  SCI: { WW: 20, PT: 50, QA: 30 },
  TLE: { WW: 20, PT: 60, QA: 20 },
  MAPEH: { WW: 20, PT: 60, QA: 20 },
};

/** What the three components are called in DO 015, s. 2026. */
export const COMPONENT_NAMES: Record<Component, string> = {
  WW: "Written Works",
  PT: "Performance Tasks",
  QA: "Exams",
};

const AREA_PREFIXES: Array<[RegExp, LearningArea]> = [
  [/^(FIL)/i, "FIL"],
  [/^(ENG)/i, "ENG"],
  [/^(MATH)/i, "MATH"],
  [/^(SCI)/i, "SCI"],
  [/^(AP)\b/i, "AP"],
  [/^(ESP|EDUK|VALUES|VE\b|GMRC)/i, "ESP"],
  [/^(TLE|TVL|ICT)/i, "TLE"],
  [/^(MAPEH|MUSIC|ARTS|PE\b|HEALTH)/i, "MAPEH"],
];

/** Which learning area a course belongs to, from its department or code. */
export function learningAreaOf(course: {
  code: string;
  department?: { code: string } | null;
}): LearningArea | null {
  for (const key of [course.department?.code, course.code]) {
    if (!key) continue;
    for (const [pattern, area] of AREA_PREFIXES) {
      if (pattern.test(key.trim())) return area;
    }
  }
  return null;
}

/** "TLE 10-CP" → 10. */
export function gradeOfCourse(code: string): number | null {
  const match = /(\d{1,2})/.exec(code);
  return match ? Number(match[1]) : null;
}

/**
 * The subject a class counts toward on the report card: "TLE 10" for
 * "TLE 10 – ICT: Computer Programming", "Math 10" for "MATH 10".
 */
export function subjectLabel(course: {
  code: string;
  name: string;
  department?: { code: string } | null;
}): string {
  const area = learningAreaOf(course);
  const grade = gradeOfCourse(course.code);
  if (!area) return course.name;
  const short = LEARNING_AREAS.find((a) => a.id === area)!.short;
  return grade ? `${short} ${grade}` : short;
}

/** Which of WW / PT / QA a piece of work counts toward. */
export function componentOf(assignment: {
  type: string;
  category?: { name: string } | null;
}): Component {
  const category = assignment.category?.name ?? "";
  if (/written/i.test(category)) return "WW";
  if (/perform/i.test(category)) return "PT";
  if (/quarter|exam|periodical/i.test(category)) return "QA";
  switch (assignment.type) {
    case "EXAM":
      return "QA";
    case "PRACTICUM":
    case "PROJECT":
    case "LAB_REPORT":
    case "DIAGRAM":
      return "PT";
    default:
      return "WW";
  }
}

/**
 * Adjusted Transmutation Table for SY 2026–2027 (DO 015 s. 2026, Annex D,
 * Table 4): the lowest initial grade for each transmuted grade, 100 down
 * to 60. An initial grade of 70.00 is the passing 75; 60 is the lowest.
 */
const TRANSMUTATION: Array<[number, number]> = [
  [99.5, 100],
  [98.32, 99],
  [97.14, 98],
  [95.96, 97],
  [94.78, 96],
  [93.6, 95],
  [92.42, 94],
  [91.24, 93],
  [90.06, 92],
  [88.88, 91],
  [87.7, 90],
  [86.52, 89],
  [85.34, 88],
  [84.16, 87],
  [82.98, 86],
  [81.8, 85],
  [80.62, 84],
  [79.44, 83],
  [78.26, 82],
  [77.08, 81],
  [75.9, 80],
  [74.72, 79],
  [73.54, 78],
  [72.36, 77],
  [71.18, 76],
  [70, 75],
  [65.34, 74],
  [60.67, 73],
  [56.01, 72],
  [51.34, 71],
  [46.67, 70],
  [42.01, 69],
  [37.34, 68],
  [32.68, 67],
  [28.01, 66],
  [23.35, 65],
  [18.68, 64],
  [14.01, 63],
  [9.35, 62],
  [4.68, 61],
  [0, 60],
];

/** Initial grade (0–100) → term grade (60–100), per the table above. */
export function transmute(initial: number): number {
  // The table is written to two decimals.
  const ig = Math.round(Math.max(0, Math.min(100, initial)) * 100) / 100;
  for (const [from, grade] of TRANSMUTATION) if (ig >= from) return grade;
  return 60;
}

/** Qualitative descriptors of numeric grades (DO 015 s. 2026, Table 11). */
export function descriptor(grade: number): string {
  if (grade >= 90) return "Advancing";
  if (grade >= 80) return "Benchmarking";
  if (grade >= 75) return "Connecting";
  if (grade >= 65) return "Developing";
  return "Emerging";
}

export const DESCRIPTORS = [
  { label: "Advancing", range: "90–100" },
  { label: "Benchmarking", range: "80–89" },
  { label: "Connecting", range: "75–79" },
  { label: "Developing", range: "65–74" },
  { label: "Emerging", range: "0–64" },
];

/**
 * The school year has three terms. Term (1–3) a date falls in: the year is
 * split into three equal parts between its start and end dates; work outside
 * it is clamped.
 */
export const TERMS = 3;
export function termOf(date: Date, start: Date, end: Date): 1 | 2 | 3 {
  const span = end.getTime() - start.getTime();
  if (span <= 0) return 1;
  const part = Math.floor(((date.getTime() - start.getTime()) / span) * TERMS);
  return (Math.min(TERMS - 1, Math.max(0, part)) + 1) as 1 | 2 | 3;
}

/**
 * Subjects with one grade for the whole year. None now: TLE has three terms
 * like every subject (kept so callers stay simple).
 */
export const isSingleTerm = (area: LearningArea | null): boolean =>
  area === null && false;

/** MAPEH's four parts; the MAPEH grade is their average. */
export const MAPEH_PARTS = [
  { id: "MUSIC", name: "Music" },
  { id: "ARTS", name: "Arts" },
  { id: "PE", name: "Physical Education" },
  { id: "HEALTH", name: "Health" },
] as const;
export type MapehPart = (typeof MAPEH_PARTS)[number]["id"];
export const isMapehPart = (x: unknown): x is MapehPart =>
  MAPEH_PARTS.some((p) => p.id === x);

export type ScoredItem = {
  component: Component;
  score: number;
  possible: number;
  /** Exams only: 1st/2nd Summative Test or Term Exam (weighted 30/30/40). */
  exam?: ExamPart;
};

/**
 * DO 015 class record: the Exams component is 30% 1st Summative Test,
 * 30% 2nd Summative Test and 40% Term Exam (WS ST1, WS ST2, WS TE).
 */
export type ExamPart = "ST1" | "ST2" | "TE";
export const EXAM_PARTS: ExamPart[] = ["ST1", "ST2", "TE"];
export const EXAM_WEIGHTS: Record<ExamPart, number> = {
  ST1: 30,
  ST2: 30,
  TE: 40,
};
/** Which Exams part a column is: Summative Test 1 / 2, else the Term Exam. */
export const examPartOf = (title: string): ExamPart =>
  /^summative test 1$/i.test(title.trim())
    ? "ST1"
    : /^summative test 2$/i.test(title.trim())
      ? "ST2"
      : "TE";

/**
 * A component's percentage score. Exams with parts: each part's percent
 * times its weight; a part with nothing scored yet is left out and the
 * others share its weight (like a component with no work).
 */
export function componentPercent(parts: ScoredItem[]): number | null {
  const possible = parts.reduce((sum, i) => sum + i.possible, 0);
  if (possible <= 0) return null;
  if (!parts.some((i) => i.exam)) {
    const score = parts.reduce((sum, i) => sum + i.score, 0);
    return (score / possible) * 100;
  }
  let w = 0;
  let used = 0;
  for (const p of EXAM_PARTS) {
    const mine = parts.filter((i) => (i.exam ?? "TE") === p);
    const pos = mine.reduce((sum, i) => sum + i.possible, 0);
    if (pos <= 0) continue;
    const sc = mine.reduce((sum, i) => sum + i.score, 0);
    w += (sc / pos) * 100 * EXAM_WEIGHTS[p];
    used += EXAM_WEIGHTS[p];
  }
  return used ? w / used : null;
}

/** The initial grade (before transmuting) from scored work. */
export function initialGrade(
  area: LearningArea | null,
  items: ScoredItem[],
): number | null {
  const weights = WEIGHTS[area ?? "ENG"];
  let weighted = 0;
  let weightUsed = 0;
  for (const component of ["WW", "PT", "QA"] as const) {
    const ps = componentPercent(items.filter((i) => i.component === component));
    if (ps === null) continue;
    weighted += ps * weights[component];
    weightUsed += weights[component];
  }
  return weightUsed === 0 ? null : weighted / weightUsed;
}

/**
 * One term's grade for a learning area from its scored work. A
 * component with no work yet is left out and the others share its weight.
 */
export function termGrade(
  area: LearningArea | null,
  items: ScoredItem[],
): number | null {
  const ig = initialGrade(area, items);
  return ig === null ? null : transmute(ig);
}

/**
 * Sections kept on the old rule so their grades stay as first given
 * (Grade 9 Christopher and Cornelius, Grade 10 Dorothy and Daria): Summative
 * Tests show but don't count in Term 2, and no Term Exam column is added.
 * Every other section counts both Summative Tests and the Term Exam.
 */
export const isFrozenSection = (code: string) =>
  /\b(christopher|cornelius|dorothy|daria)\b/i.test(code);
export const SUMMATIVE_SKIPPED_TERMS: number[] = [2];
export const isSummative = (title: string) =>
  /^summative test \d+$/i.test(title.trim());
/**
 * Whether a teacher's column counts in the grade. `term` is the column's
 * term; for a one-term subject (TLE), the school term it was made in.
 */
export const countsInGrade = (title: string, term: number, frozen: boolean) =>
  !(frozen && isSummative(title) && SUMMATIVE_SKIPPED_TERMS.includes(term));
