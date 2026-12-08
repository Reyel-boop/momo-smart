/**
 * Which courses have a course Reviewer and Exam (safe for the browser). The
 * questions themselves stay on the server: src/server/demo/tle/reviewers.ts.
 */
export const EXAM_QUESTION_COUNT = 50;
/** The Exam's time limit for the whole test (server: server/lib/exam.ts). */
export const EXAM_MINUTES = 60;

/**
 * Courses with a Reviewer and Exam: TLE – ICT Telecommunications (…-TEL)
 * and Computer Programming (…-CP), and the Grade 10 core subjects
 * (MATH 10, SCI 10, ENG 10, FIL 10, AP 10).
 */
export type ExamCourse = "TEL" | "CP" | "MATH10" | "SCI10" | "ENG10" | "FIL10" | "AP10";
export function examKindOf(courseCode: string): ExamCourse | null {
  if (courseCode.endsWith("-TEL")) return "TEL";
  if (courseCode.endsWith("-CP")) return "CP";
  const core = /^(MATH|SCI|ENG|FIL|AP)\s*-?\s*10\b/i.exec(courseCode.trim());
  if (core) return `${core[1]!.toUpperCase()}10` as ExamCourse;
  return null;
}

/** The TLE courses whose Exam comes from the teacher's summative test. */
export const isTleExam = (kind: ExamCourse | null) => kind === "TEL" || kind === "CP";

export const reviewerHref = (courseId: string) =>
  `/student/courses/reviewer/${courseId}`;
export const examHref = (courseId: string) =>
  `/student/courses/exam/${courseId}`;
