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
    const choices = it.choices.map(
      (_, k) => it.choices[(k + 4 - shift) % 4]!,
    ) as QuizItem["choices"];
    return {
      ...it,
      choices,
      answer: ((it.answer + shift) % 4) as QuizItem["answer"],
    };
  });
}

/**
 * One item written with the right answer first; its place among the four
 * choices is then picked from the question text (the same every time), so
 * the answer key has no pattern.
 */
export function key(
  q: string,
  right: string,
  w1: string,
  w2: string,
  w3: string,
  why: string,
): QuizItem {
  let h = 0;
  for (const ch of q) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const at = (h % 4) as 0 | 1 | 2 | 3;
  const wrong = [w1, w2, w3];
  const choices = [0, 1, 2, 3].map((k) =>
    k === at ? right : wrong.shift()!,
  ) as QuizItem["choices"];
  return { q, choices, answer: at, why };
}
