/**
 * Which courses have a course Reviewer and Exam (safe for the browser). The
 * questions themselves stay on the server: src/server/demo/tle/reviewers.ts.
 */
export const EXAM_QUESTION_COUNT = 50;
/** The Exam's time limit for the whole test (server: server/lib/exam.ts). */
export const EXAM_MINUTES = 60;

/**
 * Courses with a Reviewer and Exam: TLE – ICT Telecommunications (…-TEL)
 * and Computer Programming (…-CP); the Grade 7–10 core subjects (MATH,
 * SCI, ENG, FIL, AP, MAPEH, and Values Education as ESP / VE / VALUES /
 * GMRC, e.g. "MATH 7", "SCI 9"); and exploratory TLE 7 and TLE 8 (any
 * strand: "TLE 7-IA", "TLE 8-FCS"…). Kinds look like "MATH7", "VE10", "TLE8".
 */
export type ExamCourse = string;
export function examKindOf(courseCode: string): ExamCourse | null {
  if (courseCode.endsWith("-TEL")) return "TEL";
  if (courseCode.endsWith("-CP")) return "CP";
  const code = courseCode.trim();
  const core = /^(MATH|SCI|ENG|FIL|AP|MAPEH)\s*-?\s*(7|8|9|10)\b/i.exec(code);
  if (core) return `${core[1]!.toUpperCase()}${core[2]}`;
  const ve = /^(?:ESP|VE|VALUES|EDUK\w*|GMRC)\s*-?\s*(7|8|9|10)\b/i.exec(code);
  if (ve) return `VE${ve[1]}`;
  const tle = /^TLE\s*-?\s*(7|8)\b/i.exec(code);
  if (tle) return `TLE${tle[1]}`;
  return null;
}

/** The TLE courses whose Exam comes from the teacher's summative test. */
export const isTleExam = (kind: ExamCourse | null) => kind === "TEL" || kind === "CP";

export const reviewerHref = (courseId: string) =>
  `/student/courses/reviewer/${courseId}`;
export const examHref = (courseId: string) =>
  `/student/courses/exam/${courseId}`;
