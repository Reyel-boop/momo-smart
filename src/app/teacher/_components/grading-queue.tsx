import Link from "next/link";
import {
  ArrowRightIcon,
  ChevronDownIcon,
  ClipboardIcon,
  SlidersIcon,
} from "~/app/_components/icons";
import { fileSize, humanise, timeAgo } from "~/app/_components/format";
import {
  Avatar,
  Card,
  CardHeader,
  EmptyState,
  Pill,
} from "~/app/_components/ui";

type QueueItem = {
  id: string;
  timeliness: "ON_TIME" | "GRACE_PERIOD" | "LATE" | null;
  submittedAt: Date | null;
  wordCount: number | null;
  externalUrl: string | null;
  student: {
    id: string;
    studentNumber: string;
    user: { name: string | null };
  };
  assignment: {
    title: string;
    type: string;
    format: string;
    pointsPossible?: number;
    section: { code: string; course: { code: string } };
    rubric: { type: string } | null;
  };
  grade?: {
    status: string;
    score: number | null;
    releasedAt: Date | null;
  } | null;
  attachments: Array<{
    file: { fileName: string; mimeType: string; sizeBytes: number };
  }>;
};

const TIMELINESS: Record<
  NonNullable<QueueItem["timeliness"]>,
  { label: string; className: string }
> = {
  ON_TIME: { label: "On Time", className: "text-emerald-600" },
  GRACE_PERIOD: { label: "Grace Period", className: "text-amber-600" },
  LATE: { label: "Late", className: "text-rose-600" },
};

const pageLink =
  "border-line bg-surface text-ink hover:bg-canvas inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition";

/** Whether the teacher has checked the work and the student can see it. */
export function GradeTag({
  grade,
  pointsPossible,
}: {
  grade: { status: string; score: number | null } | null;
  pointsPossible?: number;
}) {
  if (grade?.status === "RELEASED") {
    return (
      <Pill tone="green">
        ✓ Released
        {grade.score !== null &&
          ` · ${grade.score}${pointsPossible ? `/${pointsPossible}` : ""}`}
      </Pill>
    );
  }
  if (grade?.status === "COMPLETED") {
    return <Pill tone="amber">Graded · not released</Pill>;
  }
  return <Pill tone="slate">Not checked yet</Pill>;
}

/**
 * Submissions waiting for a grade. On the dashboard (`compact`) it links to
 * the full queue; on the Grading page it pages with `nextHref`/`firstHref`.
 */
export function GradingQueue({
  items,
  total,
  sectionCount,
  compact = false,
  nextHref = null,
  firstHref = null,
  view = "TODO",
}: {
  view?: "TODO" | "CHECKED";
  items: QueueItem[];
  total: number;
  sectionCount: number;
  compact?: boolean;
  nextHref?: string | null;
  firstHref?: string | null;
}) {
  return (
    <Card className="sheet-navy">
      <CardHeader
        icon={<ClipboardIcon className="size-[18px]" />}
        title={
          view === "CHECKED" ? "Already Checked" : "Priority Grading Queue"
        }
        subtitle={
          view === "CHECKED"
            ? "Work you have graded. Released scores are visible to the student."
            : `${total} student ${total === 1 ? "file" : "files"} ready for rubric grading`
        }
        action={
          compact && (
            <>
              <Link href="/teacher/grading" className={pageLink}>
                All Sections ({sectionCount})
                <ChevronDownIcon className="size-3.5 -rotate-90" />
              </Link>
              <Link href="/teacher/grading?sort=NEWEST" className={pageLink}>
                <SlidersIcon className="size-3.5" />
                Sort
              </Link>
            </>
          )
        }
      />

      {items.length === 0 ? (
        <EmptyState>
          {view === "CHECKED"
            ? "Nothing graded yet."
            : "Nothing waiting — the queue is clear."}
        </EmptyState>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left">
              <thead>
                <tr className="bg-canvas text-muted text-[11px] font-bold tracking-wider uppercase">
                  <th className="px-5 py-3">Student</th>
                  <th className="px-4 py-3">Assignment title</th>
                  <th className="px-4 py-3">Section</th>
                  <th className="px-4 py-3">Timeline</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {items.map((item) => {
                  const attachment = item.attachments[0]?.file;
                  const timeliness = item.timeliness
                    ? TIMELINESS[item.timeliness]
                    : null;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-canvas/60 align-top transition"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar name={item.student.user.name} />
                          <div className="min-w-0">
                            <p className="text-ink truncate text-sm font-bold">
                              {item.student.user.name}
                            </p>
                            <p className="text-muted text-xs">
                              ID: #{item.student.studentNumber}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <p className="text-brand text-sm font-semibold">
                          {item.assignment.title}
                        </p>
                        <p className="text-muted mt-0.5 text-xs">
                          {attachment
                            ? `${attachment.fileName.split(".").pop()?.toUpperCase()} • ${fileSize(attachment.sizeBytes)}`
                            : item.externalUrl
                              ? "External link"
                              : item.wordCount !== null
                                ? `Text response • ${item.wordCount} words`
                                : humanise(item.assignment.type)}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <Pill tone="blue">
                          {item.assignment.section.course.code} —{" "}
                          {item.assignment.section.code}
                        </Pill>
                      </td>

                      <td className="px-4 py-4">
                        <p className="text-ink text-xs font-semibold">
                          Submitted {timeAgo(item.submittedAt)}
                        </p>
                        {timeliness && (
                          <p
                            className={`text-xs font-bold ${timeliness.className}`}
                          >
                            {timeliness.label}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <GradeTag
                          grade={item.grade ?? null}
                          pointsPossible={item.assignment.pointsPossible}
                        />
                      </td>

                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/teacher/grading/${item.id}`}
                          className="bg-navy hover:bg-navy-deep inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap text-white transition"
                        >
                          {item.grade?.status === "RELEASED" ||
                          item.grade?.status === "COMPLETED"
                            ? "View / Edit"
                            : "Grade Now"}
                          <ArrowRightIcon className="size-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="border-line flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3">
            <p className="text-muted text-xs">
              {view === "CHECKED"
                ? `Showing ${items.length} checked submissions`
                : `Showing ${items.length} of ${total} submissions needing grading`}
            </p>
            <div className="flex items-center gap-2">
              {compact ? (
                <Link
                  href="/teacher/grading"
                  className="bg-navy hover:bg-navy-deep rounded-lg px-3 py-2 text-xs font-semibold text-white transition"
                >
                  Open full queue
                </Link>
              ) : (
                <>
                  {firstHref && (
                    <Link href={firstHref} className={pageLink}>
                      First page
                    </Link>
                  )}
                  {nextHref && (
                    <Link
                      href={nextHref}
                      className="bg-navy hover:bg-navy-deep rounded-lg px-3 py-2 text-xs font-semibold text-white transition"
                    >
                      Next Page
                    </Link>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      )}
    </Card>
  );
}
