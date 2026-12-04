import { type Metadata } from "next";
import Link from "next/link";

import { LEARN_SUBJECTS, LEARN_TOTAL, type LearnSubject } from "~/server/learn";

export const metadata: Metadata = {
  title: "Free Lessons for Grade 7–11 · Momo Smart",
  description:
    "Free DepEd-aligned lessons for Philippine high school students: Grade 10 Math, Science, English, Filipino and Araling Panlipunan, and TLE from Grade 7 to 11.",
  alternates: { canonical: "/learn" },
};

export default function LearnHome() {
  const groups = [
    "Grade 10 core subjects",
    "TLE (Technology and Livelihood Education)",
  ] as const;
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="bg-brand-soft text-brand inline-flex rounded-full px-3 py-1 text-xs font-bold tracking-[0.12em] uppercase">
        Free · no account needed
      </p>
      <h1 className="text-ink mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
        Free lessons
      </h1>
      <p className="text-muted mt-3 max-w-3xl text-base leading-relaxed sm:text-lg">
        {LEARN_TOTAL} lessons from Momo&apos;s built-in curriculum, following
        the DepEd learning competencies. Each lesson has a written lecture with
        worked examples, a short reading and self-check questions. Read them
        here for free; teachers who use Momo also get the quizzes, games and
        grades that go with them.
      </p>

      {groups.map((group) => {
        const list = LEARN_SUBJECTS.filter((s) => s.group === group);
        return (
          <section key={group} className="mt-12">
            <h2 className="text-ink text-xl font-extrabold">{group}</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((s) => (
                <SubjectCard key={s.slug} subject={s} />
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}

function SubjectCard({ subject }: { subject: LearnSubject }) {
  return (
    <Link
      href={`/learn/${subject.slug}`}
      className="border-line bg-surface hover:border-brand/40 hover:shadow-card block rounded-2xl border p-5 transition"
    >
      <p className="text-brand text-xs font-bold tracking-wide uppercase">
        {subject.department}
      </p>
      <h3 className="text-ink mt-1.5 text-lg font-bold">{subject.name}</h3>
      <p className="text-muted mt-2 text-sm leading-relaxed">{subject.description}</p>
      <p className="text-muted mt-3 text-xs font-semibold">
        {subject.units.length} {subject.units.length === 1 ? "unit" : "units"} ·{" "}
        {subject.lessonCount} lessons
      </p>
    </Link>
  );
}
