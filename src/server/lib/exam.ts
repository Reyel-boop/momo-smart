/**
 * The course Reviewer and Exam, one of each per class, for TLE – ICT
 * Telecommunications and Computer Programming. Both hold the same 50 items
 * of the teacher's End-of-Term summative test and are taken one question at
 * a time, in focus mode:
 *
 *  - Reviewer: practice. 90 seconds a question, the answer and the reason
 *    shown after each, unlimited tries, open to everyone.
 *  - Exam: 50 minutes for the whole test. Students move freely between
 *    the questions (skip one, come back, change an answer) and submit all
 *    at once; at 50 minutes it is submitted for them. No answers shown
 *    until the end, one try, and closed until the teacher opens it
 *    (publishedAt).
 *
 * Each is made the first time someone opens it, with a fixed id
 * (`reviewer-<section id>`, `summative-<section id>`), so it can never be
 * made twice. (Old `exam-…` rows, from an earlier Bloom's Exam, are kept in
 * the database but no longer shown.)
 */
import { randomUUID } from "node:crypto";

import type { Prisma, PrismaClient } from "../../../generated/prisma";
import { reviewerForCourse } from "../demo/tle/reviewers";

export const EXAM_SETS = {
  reviewer: {
    prefix: "reviewer-",
    title: "Reviewer",
    seconds: 90,
    tries: 1000,
    instructions:
      "Practice for the summative test: 50 questions, one at a time. Read each one carefully and pick the best answer, then read why it is right. Try as many times as you like; your best score is saved.",
  },
  exam: {
    prefix: "summative-",
    title: "Exam",
    /** Unused: the Exam has one clock for the whole test (EXAM_MINUTES). */
    seconds: 60,
    tries: 1,
    instructions:
      "The summative test: 50 questions in 50 minutes. Skip a question and come back to it while you still have time, and change your answers if you want. When you are sure, submit all your answers at once. At 50 minutes your answers are submitted for you. You have one try.",
  },
} as const;
export type ExamKind = keyof typeof EXAM_SETS;

/** The Exam's time limit for the whole test. */
export { EXAM_MINUTES } from "../../lib/exam";
/** Allowance for network delay before a late save stops counting. */
export const EXAM_GRACE_SECONDS = 10;
/**
 * Leaving the Exam screen (another app, tab, or minimizing) is not allowed:
 * a warning each time, and on this many times the Exam is submitted.
 */
export const EXAM_MAX_LEAVES = 3;

/** Prisma filter for Reviewers and Exams. */
export const EXAM_WHERE = {
  OR: Object.values(EXAM_SETS).map((set) => ({
    id: { startsWith: set.prefix },
  })),
};
export const examIdFor = (sectionId: string, kind: ExamKind = "reviewer") =>
  `${EXAM_SETS[kind].prefix}${sectionId}`;
/** Which set an assessment id is, or null for anything else. */
export const examKindOfId = (id: string): ExamKind | null =>
  id.startsWith(EXAM_SETS.exam.prefix)
    ? "exam"
    : id.startsWith(EXAM_SETS.reviewer.prefix)
      ? "reviewer"
      : null;
export const isExamId = (id: string) => examKindOfId(id) !== null;

/**
 * Sample (test) students: LRN starting with 999. The teacher uses them to
 * check the Exam before giving it, so for them it is always open and can be
 * taken again.
 */
export const SAMPLE_LRN_PREFIX = "999";
/** Tries a sample student gets on the Exam. */
export const SAMPLE_EXAM_TRIES = 1000;

export async function isSampleStudent(db: PrismaClient, studentId: string) {
  const student = await db.studentProfile.findUnique({
    where: { id: studentId },
    select: { studentNumber: true },
  });
  return student?.studentNumber.startsWith(SAMPLE_LRN_PREFIX) ?? false;
}

const LABELS = ["A", "B", "C", "D"];

/**
 * The class's Reviewer or Exam id, making it first if the course has one and
 * the class doesn't yet. Null when the course has none. A new Exam starts
 * closed; a Reviewer starts open.
 */
export async function ensureExam(
  db: PrismaClient,
  section: { id: string; courseCode: string },
  kind: ExamKind = "reviewer",
): Promise<string | null> {
  const items = reviewerForCourse(section.courseCode);
  if (!items) return null;
  const set = EXAM_SETS[kind];
  const id = examIdFor(section.id, kind);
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
        title: set.title,
        instructions: set.instructions,
        totalPoints: items.length,
        maxAttempts: set.tries,
        allowScratchpad: false,
        publishedAt: kind === "exam" ? null : new Date(),
        questions: { create: questions },
      },
    });
  } catch (error) {
    // Made at the same moment by another request: that one is it.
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
 * One student's own order of the Reviewer or Exam, fixed for their try (`seed` is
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
