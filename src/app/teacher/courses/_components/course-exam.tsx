import Link from "next/link";

import { ArrowRightIcon } from "~/app/_components/icons";
import { Card } from "~/app/_components/ui";
import { reviewerForCourse } from "~/server/demo/tle/reviewers";

const LABELS = ["A", "B", "C", "D"];

/**
 * The course Reviewer (Telecommunications, Computer Programming) for the
 * teacher: where students find it, where the scores are, and all 50 items
 * of the summative test with their answers.
 */
export function CourseExam({
  courseCode,
  sections,
}: {
  courseCode: string;
  sections: { id: string; code: string }[];
}) {
  const items = reviewerForCourse(courseCode);
  if (!items) return null;

  return (
    <Card className="overflow-hidden">
      <div className="bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-5 text-white">
        <p className="text-xs font-black tracking-wide text-white/80 uppercase">
          📚 Reviewer · {items.length} items from the End-of-Term 1 Summative
          Test
        </p>
        <p className="mt-1 max-w-3xl text-sm text-white/90">
          Your students find it on their <b>Courses</b> page: the purple{" "}
          <b>Open the Reviewer</b> button on this course. It is open now and is
          for practice: one question at a time, 1½ minutes each, the answer and
          the reason shown after each, and as many tries as they like. Their
          best score shows on Class Progress.
        </p>
        <p className="mt-2 max-w-3xl text-sm text-white/90">
          🔀 Each try shuffles the order of the questions and of the choices, so
          students learn the answers, not the letters.
        </p>
        {sections.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {sections.map((section) => (
              <Link
                key={section.id}
                href={`/teacher/progress?section=${section.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-black text-indigo-700 shadow hover:bg-white/90"
              >
                {section.code}: Reviewer scores
                <ArrowRightIcon className="size-4" />
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-xs text-white/70">
            Start teaching this course to a section and its students get the
            Reviewer.
          </p>
        )}
      </div>

      <details className="group">
        <summary className="text-brand hover:bg-canvas flex cursor-pointer list-none items-center gap-1 px-6 py-4 text-sm font-bold [&::-webkit-details-marker]:hidden">
          <span className="inline-block transition group-open:rotate-90">
            ›
          </span>
          See the {items.length} items and answers
        </summary>
        <ol className="space-y-3 px-6 pb-6">
          {items.map((item, i) => (
            <li
              key={item.q}
              className="border-line rounded-xl border px-4 py-3 text-sm"
            >
              <p className="text-ink font-bold whitespace-pre-line">
                {i + 1}. {item.q}
              </p>
              <ul className="mt-1.5 grid gap-1 sm:grid-cols-2">
                {item.choices.map((choice, k) => (
                  <li
                    key={k}
                    className={
                      k === item.answer
                        ? "font-bold text-emerald-700"
                        : "text-muted"
                    }
                  >
                    {LABELS[k]}. {choice}
                    {k === item.answer && " ✓"}
                  </li>
                ))}
              </ul>
              <p className="text-muted mt-1.5 text-xs">{item.why}</p>
            </li>
          ))}
        </ol>
      </details>
    </Card>
  );
}
