import Link from "next/link";

import { api } from "~/trpc/server";

import { FillClass } from "../class-record";
import { GradeSheet } from "./grade-sheet";
import { RecordSheet } from "./record-sheet";
import { SourceToggle } from "./source-toggle";

/**
 * The class record of one class, in DepEd format, right on the page: the
 * online/manual switch, the terms, and the sheet to type scores in.
 */
export async function ClassRecordPanel({
  sectionId,
  term,
  termHref,
}: {
  sectionId: string;
  /** 1–3, or 0 for the grade sheet (all terms). */
  term: number;
  /** Link to this page showing another term. */
  termHref: (term: number) => string;
}) {
  const sheet = term === 0;
  const [r, gs] = await Promise.all([
    api.grading.classRecord({
      sectionId,
      term: Math.min(3, Math.max(1, term)),
    }),
    sheet ? api.grading.gradeSheet({ sectionId }) : null,
  ]);
  return (
    <section className="border-line bg-surface shadow-card space-y-4 rounded-2xl border p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-ink text-lg font-extrabold">📋 Class record</h2>
        </div>
        <SourceToggle sectionId={sectionId} source={r.source} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
        <div className="flex flex-wrap gap-2">
          {!r.singleTerm &&
            [1, 2, 3].map((x) => (
              <Link
                key={x}
                href={termHref(x)}
                scroll={false}
                className={`rounded-lg px-3 py-1.5 ${!sheet && x === r.term ? "bg-navy text-white" : "bg-canvas text-ink hover:bg-brand-soft"}`}
              >
                Term {x}
              </Link>
            ))}
          {r.singleTerm && (
            <Link
              href={termHref(1)}
              scroll={false}
              className={`rounded-lg px-3 py-1.5 ${!sheet ? "bg-navy text-white" : "bg-canvas text-ink hover:bg-brand-soft"}`}
            >
              Scores
            </Link>
          )}
          <Link
            href={termHref(0)}
            scroll={false}
            className={`rounded-lg px-3 py-1.5 ${sheet ? "bg-navy text-white" : "bg-canvas text-ink hover:bg-brand-soft"}`}
          >
            📊 Grade sheet
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href={`/teacher/grades/class-record?section=${sectionId}&term=${r.term}`}
            className="text-brand hover:underline"
          >
            🖨️ Print
          </Link>
          <details className="relative">
            <summary className="text-muted hover:text-ink cursor-pointer">
              Need a file?
            </summary>
            <div className="border-line bg-surface absolute right-0 z-10 mt-2 flex w-56 flex-col gap-2 rounded-xl border p-3 shadow-lg">
              <a
                href={`/teacher/grades/class-record/xlsx?section=${sectionId}`}
                className="text-brand hover:underline"
              >
                Excel copy
              </a>
              <a
                href={`/teacher/grades/ecr?section=${sectionId}`}
                className="text-brand hover:underline"
              >
                DepEd E-Class Record
              </a>
              <a
                href={`/teacher/grades/ecr?section=${sectionId}&blank=1`}
                className="text-brand hover:underline"
              >
                Blank E-Class Record
              </a>
            </div>
          </details>
        </div>
      </div>

      {r.learners.length === 0 && <FillClass sectionId={sectionId} />}

      {gs ? (
        <GradeSheet sectionId={sectionId} s={gs} />
      ) : (
        <div className="overflow-x-auto text-[13px] text-slate-900">
          <RecordSheet sectionId={sectionId} r={r} />
        </div>
      )}
    </section>
  );
}
