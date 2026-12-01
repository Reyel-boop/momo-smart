import { type Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ChevronRightIcon } from "~/app/_components/icons";
import { Card, Pill } from "~/app/_components/ui";
import { api } from "~/trpc/server";
import { UnitQuestionsForm } from "../../_components/unit-questions-form";

export const metadata: Metadata = { title: "Reviewer · Momo Smart" };
export const dynamic = "force-dynamic";

/** A course's Reviewer (Telecommunications, Computer Programming). */
export default async function ReviewerPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const reviewer = await api.assessment.exam({ courseId });
  if (!reviewer) notFound();
  const courseHref = `/student/courses?course=${reviewer.course.id}`;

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
              {reviewer.course.name}
            </Link>
          </li>
          <li className="flex items-center gap-1.5">
            <ChevronRightIcon className="size-3.5" />
            <span className="text-brand" aria-current="page">
              Reviewer
            </span>
          </li>
        </ol>
      </nav>

      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-brand text-[11px] font-bold tracking-wide uppercase">
              {reviewer.course.name}
            </p>
            <h1 className="text-ink mt-1 text-2xl font-extrabold">
              📚 {reviewer.course.name}: Reviewer
            </h1>
            {reviewer.instructions && (
              <p className="text-muted mt-2 text-sm">{reviewer.instructions}</p>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Pill tone="blue">{reviewer.questionCount} questions</Pill>
            {reviewer.bestScore !== null ? (
              <Pill tone="green">
                Best: {reviewer.bestScore}/{reviewer.totalPoints}
              </Pill>
            ) : (
              <Pill tone="slate">Practice</Pill>
            )}
          </div>
        </div>
        <p className="border-line bg-canvas text-muted mt-5 rounded-xl border px-4 py-3 text-sm">
          These are the questions of your{" "}
          <b className="text-ink">summative test</b>. Practice here until you
          know <b className="text-ink">why</b> each answer is right. The order
          changes every try, so learn the answers, not the letters. You can do
          it! 💪
        </p>
      </Card>

      <UnitQuestionsForm quiz={reviewer} courseHref={courseHref} practice />
    </div>
  );
}
