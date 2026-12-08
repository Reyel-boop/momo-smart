import type { QuizItem } from "../grade10-quiz";

/** One multiple-choice item: question, four choices, the right one, why. */
export const item = (
  q: string,
  choices: [string, string, string, string],
  answer: 0 | 1 | 2 | 3,
  why: string,
): QuizItem => ({ q, choices, answer, why });
