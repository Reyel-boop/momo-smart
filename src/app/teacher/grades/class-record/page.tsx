import { type Metadata } from "next";
import Link from "next/link";

import { PrintButton } from "~/app/teacher/grades/student/[studentId]/print-button";
import { descriptor } from "~/server/lib/deped";
import { api } from "~/trpc/server";

export const metadata: Metadata = { title: "Class record · Momo Smart" };
export const dynamic = "force-dynamic";

const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #class-record, #class-record * { visibility: visible !important; }
  #class-record { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; padding: 0 !important; }
  @page { size: legal landscape; margin: 7mm; }
}`;

const cell = "border border-slate-500 px-1 py-0.5 text-center";
const NAMES = { WW: "WRITTEN WORKS", PT: "PERFORMANCE TASKS", QA: "EXAMS" } as const;
const COMPS = ["WW", "PT", "QA"] as const;

/** The DepEd class record for one class and term, ready to print. */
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

  const groups = [
    { label: "MALE", rows: r.learners.filter((l) => l.sex === "M") },
    { label: "FEMALE", rows: r.learners.filter((l) => l.sex === "F") },
    { label: "SEX NOT SET", rows: r.learners.filter((l) => l.sex !== "M" && l.sex !== "F") },
  ].filter((g) => g.rows.length);

  const highest = (c: (typeof COMPS)[number]) => r.columns[c].reduce((s, x) => s + x.possible, 0);
  const show = (v: number | null | undefined) => (v === null || v === undefined ? "" : Number.isInteger(v) ? v : v.toFixed(1));
  let n = 0;

  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          <Link href={`/teacher/grades?section=${section}`} className="text-brand hover:underline">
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
        <PrintButton />
      </div>

      <div id="class-record" className="overflow-x-auto bg-white p-4 text-[9px] text-slate-900 shadow-sm">
        <p className="text-center text-sm font-black">CLASS RECORD</p>
        <p className="mb-2 text-center text-[9px] italic">(Pursuant to DepEd Order No. 015, s. 2026)</p>
        <div className="mb-2 grid grid-cols-4 gap-x-4 gap-y-1 text-[10px]">
          <p>School: <b>{r.school.name}</b></p>
          <p>School ID: <b>{r.school.depedId ?? ""}</b></p>
          <p>School Year: <b>{r.schoolYear}</b></p>
          <p>{r.singleTerm ? "One-term subject" : <>Term: <b>{r.term}</b></>}</p>
          <p>Section: <b>{r.section}</b></p>
          <p className="col-span-2">Subject: <b>{r.course}</b></p>
          <p>Teacher: <b>{r.teacher}</b></p>
        </div>

        <table className="border-collapse">
          <thead>
            <tr className="bg-slate-100">
              <th className={cell} rowSpan={3}>#</th>
              <th className={`${cell} min-w-[150px]`} rowSpan={3}>LEARNERS&apos; NAMES</th>
              {COMPS.map((c) => (
                <th key={c} className={cell} colSpan={r.columns[c].length + 3}>
                  {NAMES[c]} ({r.weights[c]}%)
                </th>
              ))}
              <th className={cell} rowSpan={3}>Initial Grade</th>
              <th className={cell} rowSpan={3}>Term Grade</th>
            </tr>
            <tr className="bg-slate-100">
              {COMPS.map((c) => [
                ...r.columns[c].map((col) => (
                  <th key={col.id} className={`${cell} max-w-[60px] font-semibold`} title={col.title}>
                    <span className="block truncate">{col.title}</span>
                  </th>
                )),
                <th key={`${c}-t`} className={cell}>Total</th>,
                <th key={`${c}-ps`} className={cell}>PS</th>,
                <th key={`${c}-ws`} className={cell}>WS</th>,
              ])}
            </tr>
            <tr className="bg-slate-50">
              {COMPS.map((c) => [
                ...r.columns[c].map((col) => (
                  <th key={col.id} className={cell}>{show(col.possible)}</th>
                )),
                <th key={`${c}-t`} className={cell}>{show(highest(c))}</th>,
                <th key={`${c}-ps`} className={cell}>100</th>,
                <th key={`${c}-ws`} className={cell}>{r.weights[c]}%</th>,
              ])}
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => [
              <tr key={g.label} className="bg-slate-200 font-bold">
                <td className={cell} />
                <td className={`${cell} text-left`} colSpan={1 + COMPS.reduce((s, c) => s + r.columns[c].length + 3, 0) + 2}>
                  {g.label}
                </td>
              </tr>,
              ...g.rows.map((l) => (
                <tr key={l.id}>
                  <td className={cell}>{++n}</td>
                  <td className={`${cell} text-left whitespace-nowrap`}>{l.name}</td>
                  {COMPS.map((c) => [
                    ...r.columns[c].map((col) => (
                      <td key={col.id} className={cell}>{show(l.cells[col.id])}</td>
                    )),
                    <td key={`${c}-t`} className={`${cell} font-semibold`}>{l.totals[c].possible ? show(l.totals[c].score) : ""}</td>,
                    <td key={`${c}-ps`} className={cell}>{show(l.totals[c].ps)}</td>,
                    <td key={`${c}-ws`} className={`${cell} font-semibold`}>{show(l.totals[c].ws)}</td>,
                  ])}
                  <td className={`${cell} font-semibold`}>{show(l.initial)}</td>
                  <td className={`${cell} font-black ${l.grade !== null && l.grade < 75 ? "text-rose-700" : ""}`} title={l.grade !== null ? descriptor(l.grade) : ""}>
                    {show(l.grade)}
                  </td>
                </tr>
              )),
            ])}
          </tbody>
        </table>
        <p className="mt-2 text-[8px] text-slate-500">
          PS = total ÷ highest possible × 100. WS = PS × weight. Initial Grade = sum of WS; Term Grade from the Adjusted Transmutation Table for SY 2026–2027.
          Blank = not checked or excused (not counted). Made in Momo Smart.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-16 text-[9px]">
          <div>
            <div className="border-b border-slate-600 text-center font-bold">{r.teacher}</div>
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
