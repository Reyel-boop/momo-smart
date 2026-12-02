/**
 * Which courses have a course Reviewer and Exam (safe for the browser). The
 * questions themselves stay on the server: src/server/demo/tle/reviewers.ts.
 */
export const EXAM_QUESTION_COUNT = 50;
/** The Exam's time limit for the whole test (server: server/lib/exam.ts). */
export const EXAM_MINUTES = 50;

/** TLE – ICT Telecommunications (…-TEL) and Computer Programming (…-CP). */
export function examKindOf(courseCode: string): "TEL" | "CP" | null {
  if (courseCode.endsWith("-TEL")) return "TEL";
  if (courseCode.endsWith("-CP")) return "CP";
  return null;
}

export const reviewerHref = (courseId: string) =>
  `/student/courses/reviewer/${courseId}`;
export const examHref = (courseId: string) =>
  `/student/courses/exam/${courseId}`;
