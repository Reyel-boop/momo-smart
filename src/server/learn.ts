/**
 * The free lesson library (/learn): Momo's built-in curriculum as public
 * pages anyone can read without an account — each lesson's written lecture,
 * its short reading and the self-check questions.
 *
 * Never shown here: Unit Questions, Live Quiz banks, Reviewers and Exams
 * (those stay inside Momo, where they are graded).
 */
import "server-only";

import { GRADE10_SUBJECTS, type DemoSubject } from "./demo/grade10";
import { GRADE10_LECTURES } from "./demo/lectures";
import { TLE_SUBJECTS } from "./demo/tle";

export type LearnLesson = {
  slug: string;
  title: string;
  summary: string;
  reading: string;
  questions: string[];
  /** The written lecture (Markdown); empty when the lesson has only a reading. */
  lecture: string;
  videoId: string | null;
  unitTitle: string;
  unitNumber: number;
};

export type LearnUnit = {
  number: number;
  title: string;
  description: string;
  lessons: LearnLesson[];
};

export type LearnSubject = {
  slug: string;
  code: string;
  name: string;
  department: string;
  description: string;
  group: "Grade 10 core subjects" | "TLE (Technology and Livelihood Education)";
  units: LearnUnit[];
  lessonCount: number;
};

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function build(): LearnSubject[] {
  // One page per lesson: a course that repeats another's lessons word for
  // word (TLE 10 Computer Programming = TLE 9's) is left out, so Google
  // never sees the same page twice.
  const seen = new Set<string>();
  const out: LearnSubject[] = [];
  const all: Array<[DemoSubject, LearnSubject["group"]]> = [
    ...GRADE10_SUBJECTS.map((s) => [s, "Grade 10 core subjects"] as [DemoSubject, LearnSubject["group"]]),
    ...TLE_SUBJECTS.map((s) => [s, "TLE (Technology and Livelihood Education)"] as [DemoSubject, LearnSubject["group"]]),
  ];
  for (const [subject, group] of all) {
    const units: LearnUnit[] = [];
    subject.units.forEach((unit, index) => {
      const slugs = new Set<string>();
      const lessons: LearnLesson[] = [];
      for (const lesson of unit.lessons) {
        if (seen.has(lesson.title)) continue;
        seen.add(lesson.title);
        const lecture = lesson.lecture ?? GRADE10_LECTURES[lesson.title];
        let slug = slugify(lesson.title) || "lesson";
        while (slugs.has(slug)) slug += "-2";
        slugs.add(slug);
        lessons.push({
          slug,
          title: lesson.title,
          summary: lesson.summary,
          reading: lesson.reading,
          questions: lesson.questions,
          lecture: lecture?.lecture ?? "",
          videoId: lecture?.videoId ?? null,
          unitTitle: unit.title,
          unitNumber: index + 1,
        });
      }
      if (lessons.length) units.push({ number: index + 1, title: unit.title, description: unit.description, lessons });
    });
    const lessonCount = units.reduce((n, u) => n + u.lessons.length, 0);
    if (!lessonCount) continue;
    out.push({
      slug: subject.key.toLowerCase(),
      code: subject.code,
      name: subject.name,
      department: subject.department,
      description: subject.description,
      group,
      units,
      lessonCount,
    });
  }
  // Lesson slugs must be unique within a subject (across its units too).
  for (const s of out) {
    const used = new Set<string>();
    for (const u of s.units) for (const l of u.lessons) {
      while (used.has(l.slug)) l.slug += "-2";
      used.add(l.slug);
    }
  }
  return out;
}

export const LEARN_SUBJECTS: LearnSubject[] = build();

export function learnSubject(slug: string) {
  return LEARN_SUBJECTS.find((s) => s.slug === slug) ?? null;
}

/** The lesson with the lessons before and after it in the same subject. */
export function learnLesson(subjectSlug: string, lessonSlug: string) {
  const subject = learnSubject(subjectSlug);
  if (!subject) return null;
  const flat = subject.units.flatMap((u) => u.lessons);
  const index = flat.findIndex((l) => l.slug === lessonSlug);
  if (index < 0) return null;
  return {
    subject,
    lesson: flat[index]!,
    previous: flat[index - 1] ?? null,
    next: flat[index + 1] ?? null,
  };
}

export const LEARN_TOTAL = LEARN_SUBJECTS.reduce((n, s) => n + s.lessonCount, 0);
