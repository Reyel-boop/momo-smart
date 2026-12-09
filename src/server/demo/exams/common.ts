import type { QuizItem } from "../grade10-quiz";

/** One multiple-choice item: question, four choices, the right one, why. */
export const item = (
  q: string,
  choices: [string, string, string, string],
  answer: 0 | 1 | 2 | 3,
  why: string,
): QuizItem => ({ q, choices, answer, why });

/**
 * Moves each item's choices around (the same way every time) so the right
 * answer isn't always in the same position on the teacher's answer key.
 * Students see choices shuffled anyway.
 */
export function spread(items: QuizItem[]): QuizItem[] {
  return items.map((it, i) => {
    const shift = (i * 3 + 1) % 4;
    const choices = it.choices.map((_, k) => it.choices[(k + 4 - shift) % 4]!) as QuizItem["choices"];
    return { ...it, choices, answer: ((it.answer + shift) % 4) as QuizItem["answer"] };
  });
}
