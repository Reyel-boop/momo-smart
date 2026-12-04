import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LEARN_SUBJECTS, learnSubject } from "~/server/learn";

type Params = Promise<{ subject: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return LEARN_SUBJECTS.map((s) => ({ subject: s.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const subject = learnSubject((await params).subject);
  if (!subject) return {};
  return {
    title: `${subject.name}: free lessons · Momo Smart`,
    description: `${subject.lessonCount} free ${subject.name} lessons: ${subject.description}`,
    alternates: { canonical: `/learn/${subject.slug}` },
  };
}

export default async function SubjectPage({ params }: { params: Params }) {
  const subject = learnSubject((await params).subject);
  if (!subject) notFound();
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <nav aria-label="Breadcrumb" className="text-muted text-sm">
        <Link href="/learn" className="hover:text-ink font-semibold">
          Free lessons
        </Link>
        <span className="mx-2">/</span>
        <span>{subject.name}</span>
      </nav>
      <p className="text-brand mt-6 text-xs font-bold tracking-wide uppercase">
        {subject.department}
      </p>
      <h1 className="text-ink mt-1.5 text-3xl font-extrabold tracking-tight sm:text-4xl">
        {subject.name}
      </h1>
      <p className="text-muted mt-3 text-base leading-relaxed sm:text-lg">
        {subject.description}
      </p>

      <ol className="mt-10 space-y-6">
        {subject.units.map((unit) => (
          <li key={unit.number} className="border-line bg-surface rounded-2xl border p-5 sm:p-6">
            <h2 className="text-ink text-lg font-extrabold">
              Unit {unit.number}: {unit.title}
            </h2>
            <p className="text-muted mt-1 text-sm">{unit.description}</p>
            <ul className="mt-4 space-y-2">
              {unit.lessons.map((lesson) => (
                <li key={lesson.slug}>
                  <Link
                    href={`/learn/${subject.slug}/${lesson.slug}`}
                    className="hover:bg-canvas -mx-2 block rounded-lg px-2 py-2 transition"
                  >
                    <span className="text-brand font-semibold">{lesson.title}</span>
                    <span className="text-muted block text-sm">{lesson.summary}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </main>
  );
}
