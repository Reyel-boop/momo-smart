import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { LessonMarkdown } from "~/app/student/courses/_components/markdown";
import { LEARN_SUBJECTS, learnLesson } from "~/server/learn";

type Params = Promise<{ subject: string; lesson: string }>;

export const dynamicParams = false;

export function generateStaticParams() {
  return LEARN_SUBJECTS.flatMap((s) =>
    s.units.flatMap((u) => u.lessons.map((l) => ({ subject: s.slug, lesson: l.slug }))),
  );
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { subject: s, lesson: l } = await params;
  const found = learnLesson(s, l);
  if (!found) return {};
  return {
    title: `${found.lesson.title} · ${found.subject.name} · Momo Smart`,
    description: `${found.lesson.summary} A free ${found.subject.name} lesson with worked examples and self-check questions.`,
    alternates: { canonical: `/learn/${s}/${l}` },
  };
}

export default async function LessonPage({ params }: { params: Params }) {
  const { subject: s, lesson: l } = await params;
  const found = learnLesson(s, l);
  if (!found) notFound();
  const { subject, lesson, previous, next } = found;
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <nav aria-label="Breadcrumb" className="text-muted text-sm">
        <Link href="/learn" className="hover:text-ink font-semibold">
          Free lessons
        </Link>
        <span className="mx-2">/</span>
        <Link href={`/learn/${subject.slug}`} className="hover:text-ink font-semibold">
          {subject.name}
        </Link>
      </nav>

      <article className="border-line bg-surface mt-6 rounded-2xl border p-5 sm:p-8">
        <p className="text-brand text-xs font-bold tracking-wide uppercase">
          Unit {lesson.unitNumber}: {lesson.unitTitle}
        </p>
        <h1 className="text-ink mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {lesson.title}
        </h1>
        <p className="text-muted mt-2 text-base">{lesson.summary}</p>

        {lesson.videoId && (
          <section className="mt-6" aria-label="Video discussion">
            <h2 className="text-ink text-base font-bold">Video discussion</h2>
            {/* Privacy-enhanced YouTube player: no YouTube cookies until
                the visitor presses play. Loaded only when scrolled into view. */}
            <div className="border-line mt-3 aspect-video w-full overflow-hidden rounded-xl border bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${lesson.videoId}?rel=0`}
                title={`Video discussion: ${lesson.title}`}
                loading="lazy"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="h-full w-full"
              />
            </div>
            <p className="text-muted mt-2 text-xs">
              Video from YouTube.{" "}
              <a
                href={`https://www.youtube.com/watch?v=${lesson.videoId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand font-semibold hover:underline"
              >
                Watch on YouTube
              </a>
            </p>
          </section>
        )}

        <div className="border-line mt-6 border-t pt-6">
          <h2 className="text-ink mb-4 text-base font-bold">Lesson</h2>
          <LessonMarkdown source={lesson.lecture || lesson.reading} />
        </div>

        {lesson.lecture && lesson.reading && (
          <section className="bg-canvas mt-8 rounded-xl p-5">
            <h2 className="text-ink text-base font-bold">In short</h2>
            <p className="text-muted mt-2 text-sm leading-relaxed">{lesson.reading}</p>
          </section>
        )}

        {lesson.questions.length > 0 && (
          <section className="mt-8">
            <h2 className="text-ink text-lg font-bold">Check your understanding</h2>
            <p className="text-muted mt-1 text-sm">
              Answer these in your notebook, then look back at the lesson to check.
            </p>
            <ol className="text-muted mt-3 list-decimal space-y-2 pl-6 text-sm leading-relaxed">
              {lesson.questions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ol>
          </section>
        )}

      </article>

      <nav aria-label="More lessons" className="mt-6 grid gap-3 sm:grid-cols-2">
        {previous ? (
          <Link
            href={`/learn/${subject.slug}/${previous.slug}`}
            className="border-line bg-surface hover:border-brand/40 rounded-xl border p-4 transition"
          >
            <span className="text-muted text-xs font-semibold">← Previous lesson</span>
            <span className="text-ink block font-semibold">{previous.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            href={`/learn/${subject.slug}/${next.slug}`}
            className="border-line bg-surface hover:border-brand/40 rounded-xl border p-4 text-right transition"
          >
            <span className="text-muted text-xs font-semibold">Next lesson →</span>
            <span className="text-ink block font-semibold">{next.title}</span>
          </Link>
        )}
      </nav>

      <p className="text-muted mt-10 text-center text-sm">
        Teachers: in Momo, this lesson comes with Unit Questions, live quiz
        games and an automatic gradebook.{" "}
        <Link href="/demo" className="text-brand font-semibold hover:underline">
          Try the demo
        </Link>
      </p>
    </main>
  );
}
