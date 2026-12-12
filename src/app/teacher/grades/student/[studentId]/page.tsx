import { type Metadata } from "next";
import Link from "next/link";

import { ReportCardSheet } from "~/app/_components/report-card-sheet";
import { api } from "~/trpc/server";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Report Card · Momo Smart" };
export const dynamic = "force-dynamic";

/** Only the card itself is printed, not the menu around it. */
const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  .report-card, .report-card * { visibility: visible !important; }
  .report-card { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; border: 0 !important; }
  @page { margin: 12mm; }
}`;

/** A student's Learner's Progress Report Card (DepEd SF9 layout). */
export default async function ReportCardPage({
  params,
  searchParams,
}: {
  params: Promise<{ studentId: string }>;
  searchParams: Promise<{ section?: string }>;
}) {
  const { studentId } = await params;
  const { section } = await searchParams;
  const head = await api.advisory.signatory();
  const back = section
    ? `/teacher/grades?section=${encodeURIComponent(section)}`
    : "/teacher/grades";

  return (
    <div className="page-navy mx-auto max-w-[900px] space-y-4">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={back}
          className="text-brand text-sm font-semibold hover:underline"
        >
          ← Back to Grades
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/teacher/students/${studentId}/record`}
            className="border-line bg-surface text-ink hover:bg-canvas rounded-xl border px-4 py-2 text-sm font-bold transition"
          >
            Courses &amp; quizzes
          </Link>
          <PrintButton />
        </div>
      </div>

      <ReportCardSheet studentId={studentId} head={head} />
    </div>
  );
}
