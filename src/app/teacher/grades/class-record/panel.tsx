import Link from "next/link";

import { isMapehPart, MAPEH_PARTS } from "~/server/lib/deped";
import { canEncode } from "~/server/lib/encoding-window";
import { api } from "~/trpc/server";

import { FillClass } from "../class-record";
import { GradeSheet } from "./grade-sheet";
import { RecordSheet } from "./record-sheet";
import { SourceToggle } from "./source-toggle";
import { TermSelect } from "./term-select";

/**
 * The class record of one class, in DepEd format, right on the page: the
 * online/manual switch, the terms, and the sheet to type scores in.
 */
export async function ClassRecordPanel({
  sectionId,
  term,
  part: partParam,
  termHref,
}: {
  sectionId: string;
  /** 1–3, or 0 for the grade sheet (all terms). */
  term: number;
  /** MAPEH part: MUSIC, ARTS, PE or HEALTH (else the whole subject). */
  part?: string;
  /** Link to this page showing another term (and MAPEH part). */
  termHref: (term: number, part?: string) => string;
}) {
  const part = isMapehPart(partParam) ? partParam : null;
  const sheet = term === 0 && !part;
  const [r, gs] = await Promise.all([
    api.grading.classRecord({
      sectionId,
      term: Math.min(3, Math.max(1, term)),
      part,
    }),
    sheet ? api.grading.gradeSheet({ sectionId }) : null,
  ]);
  const enc = await api.grading.encodingStatus({ sectionId });
  const openTerms = [1, 2, 3].map((t) => canEncode(enc, t));
  const locked = !canEncode(enc, r.term);
  const fmt = (d: Date) =>
    d.toLocaleString("en-PH", {
      timeZone: "Asia/Manila",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  const openNow = enc.terms.filter((t) => t.open && t.closesAt);
  const notice = enc.frozen
    ? "🔒 This class record is locked. Its grades are final and can't be edited."
    : !enc.scheduled
      ? null
      : openNow.length > 0
        ? `✏️ Encoding open: ${openNow.map((t) => `Term ${t.term} until ${fmt(t.closesAt!)}`).join(", ")}`
        : "🔒 Grade encoding is closed. Your school admin sets when it opens.";
  return (
    <section className="border-line bg-surface shadow-card space-y-4 rounded-2xl border p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-ink text-lg font-extrabold">📋 Class record</h2>
        </div>
        {!enc.frozen && (
          <SourceToggle sectionId={sectionId} source={r.source} />
        )}
      </div>

      {(r.mapehParts || part) && (
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          {[{ id: null, name: "MAPEH (all)" }, ...MAPEH_PARTS].map((p) => (
            <Link
              key={p.id ?? "all"}
              href={termHref(sheet ? 0 : r.term, p.id ?? undefined)}
              scroll={false}
              className={`rounded-lg border px-3 py-1.5 ${p.id === part ? "border-brand bg-brand-soft text-brand" : "border-line text-ink hover:bg-canvas"}`}
            >
              {p.name}
            </Link>
          ))}
          <span className="text-muted text-xs font-normal">
            {part
              ? "Type this part's scores. The MAPEH grade is the average of Music, Arts, PE and Health."
              : "The MAPEH grade is the average of the parts that have grades."}
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
        <div className="flex flex-wrap gap-2">
          <TermSelect
            value={sheet ? termHref(0) : termHref(r.term, part ?? undefined)}
            options={[
              ...[1, 2, 3].map((x) => ({
                href: termHref(x, part ?? undefined),
                label:
                  r.singleTerm && x !== r.term
                    ? `Term ${x} (not this class)`
                    : `Term ${x}`,
                disabled: r.singleTerm && x !== r.term,
              })),
              ...(sheet
                ? [{ href: termHref(0), label: "Pick a term", disabled: true }]
                : []),
            ]}
          />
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
          <a
            href={`/teacher/grades/class-record/xlsx?section=${sectionId}`}
            className="bg-navy rounded-lg px-3 py-1.5 font-semibold text-white hover:opacity-90"
          >
            ⬇️ Download
          </a>
          <details className="relative">
            <summary className="text-muted hover:text-ink cursor-pointer">
              Need a file?
            </summary>
            <div className="border-line bg-surface absolute right-0 z-10 mt-2 flex w-56 flex-col gap-2 rounded-xl border p-3 shadow-lg">
              <a
                href={`/teacher/grades/class-record/xlsx?section=${sectionId}`}
                className="text-brand hover:underline"
              >
                Excel copy (all terms)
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

      {notice && (
        <p
          className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${openNow.length > 0 ? "bg-emerald-50 text-emerald-900" : "bg-slate-100 text-slate-700"}`}
        >
          {notice}
          {!sheet && locked && openNow.length > 0 && (
            <span className="block font-normal">
              This term is closed, so you can view it but not type.
            </span>
          )}
        </p>
      )}

      {r.learners.length === 0 && <FillClass sectionId={sectionId} />}

      {gs ? (
        <GradeSheet
          sectionId={sectionId}
          s={gs}
          openTerms={openTerms}
          scheduled={enc.scheduled}
        />
      ) : (
        <div className="overflow-x-auto text-[13px] text-slate-900">
          <fieldset disabled={locked} className="min-w-0">
            <RecordSheet sectionId={sectionId} r={r} />
          </fieldset>
        </div>
      )}
    </section>
  );
}
