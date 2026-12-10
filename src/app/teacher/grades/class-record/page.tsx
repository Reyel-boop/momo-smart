import { type Metadata } from "next";
import Link from "next/link";

import { PrintButton } from "~/app/teacher/grades/student/[studentId]/print-button";
import { canEncode } from "~/server/lib/encoding-window";
import { api } from "~/trpc/server";

import { RecordSheet } from "./record-sheet";
import { SourceToggle } from "./source-toggle";

export const metadata: Metadata = { title: "Class record · Momo Smart" };
export const dynamic = "force-dynamic";

const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #class-record, #class-record * { visibility: visible !important; }
  #class-record { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; padding: 0 !important; }
  @page { size: legal landscape; margin: 7mm; }
}`;

/** The DepEd class record for one class and term: type scores in it, or print it. */
export default async function ClassRecordPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string; term?: string }>;
}) {
  const { section, term: t } = await searchParams;
  if (!section) {
    return (
      <p className="text-muted text-sm">
        Open this from the Grades tab.{" "}
        <Link href="/teacher/grades" className="text-brand font-semibold">
          Go to Grades
        </Link>
      </p>
    );
  }
  const term = Math.min(3, Math.max(1, Number(t) || 1));
  const r = await api.grading.classRecord({ sectionId: section, term });
  const enc = await api.grading.encodingStatus({ sectionId: section });
  const locked = !canEncode(enc, r.term);

  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          <Link
            href={`/teacher/grades?section=${section}`}
            className="text-brand hover:underline"
          >
            ← Grades
          </Link>
          {!r.singleTerm &&
            [1, 2, 3].map((x) => (
              <Link
                key={x}
                href={`?section=${section}&term=${x}`}
                className={`rounded-lg px-3 py-1.5 ${x === r.term ? "bg-navy text-white" : "bg-canvas text-ink hover:bg-brand-soft"}`}
              >
                Term {x}
              </Link>
            ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {!enc.frozen && (
            <SourceToggle sectionId={section} source={r.source} />
          )}
          <PrintButton />
        </div>
      </div>

      <div
        id="class-record"
        className="overflow-x-auto bg-white p-4 text-[12px] text-slate-900 shadow-sm print:text-[9px]"
      >
        <p className="text-center text-sm font-black">CLASS RECORD</p>
        <p className="mb-2 text-center text-[9px] italic">
          (Pursuant to DepEd Order No. 015, s. 2026)
        </p>
        <div className="mb-2 grid grid-cols-4 gap-x-4 gap-y-1 text-[10px]">
          <p>
            School: <b>{r.school.name}</b>
          </p>
          <p>
            School ID: <b>{r.school.depedId ?? ""}</b>
          </p>
          <p>
            School Year: <b>{r.schoolYear}</b>
          </p>
          <p>
            {r.singleTerm ? (
              "One-term subject"
            ) : (
              <>
                Term: <b>{r.term}</b>
              </>
            )}
          </p>
          <p>
            Section: <b>{r.section}</b>
          </p>
          <p className="col-span-2">
            Subject: <b>{r.course}</b>
          </p>
          <p>
            Teacher: <b>{r.teacher}</b>
          </p>
        </div>

        <fieldset disabled={locked} className="min-w-0">
          <RecordSheet sectionId={section} r={r} />
        </fieldset>
        <p className="mt-2 text-[8px] text-slate-500">
          PS = total ÷ highest possible × 100. WS = PS × weight. Initial Grade =
          sum of WS; Term Grade from the Adjusted Transmutation Table for SY
          2026–2027. Blank = not checked or excused (not counted). Made in Momo
          Smart.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-16 text-[9px]">
          <div>
            <div className="border-b border-slate-600 text-center font-bold">
              {r.teacher}
            </div>
            <p className="text-center">Subject Teacher</p>
          </div>
          <div>
            <div className="border-b border-slate-600 pt-3" />
            <p className="text-center">School Head</p>
          </div>
        </div>
      </div>
    </div>
  );
}
