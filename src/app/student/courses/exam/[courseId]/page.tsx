import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ChevronRightIcon } from "~/app/_components/icons";
import { Card, Pill } from "~/app/_components/ui";
import { EXAM_MINUTES, reviewerHref } from "~/lib/exam";
import { api } from "~/trpc/server";
import { ExamForm } from "../../_components/exam-form";
import { UnitQuestionsForm } from "../../_components/unit-questions-form";

export const metadata: Metadata = { title: "Exam · Momo Smart" };
export const dynamic = "force-dynamic";

/**
 * A course's Exam (Telecommunications, Computer Programming): the summative
 * test items in 50 minutes (skip, go back, submit all at once), one try,
 * open when the teacher opens it.
 */
export default async function ExamPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const exam = await api.assessment.exam({ courseId, kind: "exam" });
  if (!exam) notFound();
  const courseHref = `/student/courses?course=${exam.course.id}`;
  // A try already begun or finished stays visible even if the Exam is closed.
  const available = exam.open || exam.running !== null || exam.latest !== null;

  return (
    <div className="mx-auto max-w-[900px] space-y-5">
      <nav aria-label="Breadcrumb">
        <ol className="text-muted flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          <li>
            <Link href="/student/courses" className="hover:text-ink">
              Courses
            </Link>
          </li>
          <li className="flex items-center gap-1.5">
            <ChevronRightIcon className="size-3.5" />
            <Link href={courseHref} className="hover:text-ink">
              {exam.course.name}
            </Link>
          </li>
          <li className="flex items-center gap-1.5">
            <ChevronRightIcon className="size-3.5" />
            <span className="text-brand" aria-current="page">
              Exam
            </span>
          </li>
        </ol>
      </nav>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-brand text-[11px] font-bold tracking-wide uppercase">
              {exam.course.name}
            </p>
            <h1 className="text-ink mt-1 text-2xl font-extrabold">
              📝 {exam.course.name}: Exam
            </h1>
            {exam.instructions && (
              <p className="text-muted mt-2 text-sm">{exam.instructions}</p>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Pill tone="blue">
              {exam.questionCount} questions · {EXAM_MINUTES} minutes
            </Pill>
            {exam.sample && <Pill tone="violet">🧪 Sample student</Pill>}
            {exam.bestScore !== null ? (
              <Pill tone="green">
                Score: {exam.bestScore}/{exam.totalPoints}
              </Pill>
            ) : !available ? (
              <Pill tone="amber">🔒 Not open yet</Pill>
            ) : (
              !exam.sample && <Pill tone="slate">1 try</Pill>
            )}
          </div>
        </div>
      </Card>

      {available ? (
        exam.examRun || !exam.latest ? (
          <ExamForm
            assessmentId={exam.id}
            questionCount={exam.questionCount}
            minutes={EXAM_MINUTES}
            sample={exam.sample}
            run={exam.examRun}
          />
        ) : (
          // Finished: the score and every answer with its reason.
          <UnitQuestionsForm
            quiz={exam}
            courseHref={courseHref}
            // A sample student (LRN 999…) may take it again and again.
            practice={exam.sample}
          />
        )
      ) : (
        <Card className="p-6">
          <p className="text-3xl" aria-hidden="true">
            🔒
          </p>
          <h2 className="text-ink mt-2 text-lg font-extrabold">
            The Exam is not open yet
          </h2>
          <p className="text-muted mt-1 text-sm">
            Your teacher will open it. While you wait, practice with the
            Reviewer: it has the same questions.
          </p>
          <Link
            href={reviewerHref(exam.course.id)}
            className="bg-brand mt-5 inline-flex rounded-xl px-5 py-3 text-sm font-bold text-white hover:opacity-90"
          >
            📚 Practice with the Reviewer →
          </Link>
        </Card>
      )}
    </div>
  );
}
