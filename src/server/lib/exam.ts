/**
 * The course Reviewer: one per class, for TLE – ICT Telecommunications and
 * Computer Programming. It holds the 50 items of the teacher's End-of-Term
 * summative test, for practice before the paper test. It is taken like the
 * Unit Questions (one question at a time, in focus mode), with unlimited
 * tries, no waiting between questions, and the answers shown after each.
 *
 * (In code it is still called the "exam": it replaced the earlier Bloom's
 * Exam. Those old `exam-…` rows are kept in the database but no longer
 * shown.)
 *
 * A class's Reviewer is made the first time someone opens it. Its id is
 * fixed (`reviewer-<section id>`), so it is easy to find and can never be
 * made twice.
 */
import { randomUUID } from "node:crypto";

import type { Prisma, PrismaClient } from "../../../generated/prisma";
import { reviewerForCourse } from "../demo/tle/reviewers";

export const EXAM_PREFIX = "reviewer-";
/** Prisma filter for Reviewers only. */
export const EXAM_WHERE = { id: { startsWith: EXAM_PREFIX } } as const;
/** The test items are long, so each gets a minute and a half. */
export const EXAM_SECONDS = 90;
/** Practice: as many tries as the student likes. */
export const EXAM_TRIES = 1000;
export const examIdFor = (sectionId: string) => `${EXAM_PREFIX}${sectionId}`;
export const isExamId = (id: string) => id.startsWith(EXAM_PREFIX);

const LABELS = ["A", "B", "C", "D"];

export const EXAM_INSTRUCTIONS =
  "Practice for the summative test: 50 questions, one at a time. Read each one carefully and pick the best answer, then read why it is right. Try as many times as you like; your best score is saved.";

/**
 * The class's Exam id, making the Exam first if the course has one and the
 * class doesn't yet. Null when the course has no Exam.
 */
export async function ensureExam(
  db: PrismaClient,
  section: { id: string; courseCode: string },
): Promise<string | null> {
  const items = reviewerForCourse(section.courseCode);
  if (!items) return null;
  const id = examIdFor(section.id);
  const found = await db.assessment.findUnique({
    where: { id },
    select: { id: true },
  });
  if (found) return id;

  const questions: Prisma.QuestionCreateWithoutAssessmentInput[] = items.map(
    (item, n) => ({
      id: randomUUID(),
      order: n + 1,
      type: "MULTIPLE_CHOICE",
      prompt: item.q,
      points: 1,
      explanation: item.why,
      options: {
        create: item.choices.map((text, k) => ({
          label: LABELS[k]!,
          text,
          isCorrect: k === item.answer,
          order: k,
        })),
      },
    }),
  );
  try {
    await db.assessment.create({
      data: {
        id,
        sectionId: section.id,
        title: "Reviewer",
        instructions: EXAM_INSTRUCTIONS,
        totalPoints: items.length,
        maxAttempts: EXAM_TRIES,
        allowScratchpad: false,
        publishedAt: new Date(),
        questions: { create: questions },
      },
    });
  } catch (error) {
    // Made at the same moment by another request: that one is the Exam.
    const again = await db.assessment.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!again) throw error;
  }
  return id;
}

/** A small seeded random number generator (mulberry32), 0 ≤ n < 1. */
function seededRandom(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(list: T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

type ExamQuestion = {
  id: string;
  options: { id: string; label: string; text: string }[];
};

/**
 * One student's own order of the Reviewer, fixed for their try (`seed` is
 * the try's id, so reloading shows the same thing): the questions and each
 * question's choices are shuffled, and the choices lettered A–D as shown.
 * Question and option ids never change, so scoring works the same.
 */
export function personalizeExam<Q extends ExamQuestion>(
  questions: Q[],
  seed: string,
): Q[] {
  const random = seededRandom(seed);
  return shuffle(questions, random).map((question) => ({
    ...question,
    options: shuffle(question.options, random).map((o, k) => ({
      ...o,
      label: LABELS[k] ?? o.label,
    })),
  }));
}
