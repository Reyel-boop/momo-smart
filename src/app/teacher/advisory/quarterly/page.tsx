import { type Metadata } from "next";
import Link from "next/link";

import { PrintButton } from "~/app/teacher/grades/student/[studentId]/print-button";
import { descriptor } from "~/server/lib/deped";
import { SchoolInfoBox } from "~/app/_components/school-info-box";
import { api } from "~/trpc/server";

export const metadata: Metadata = {
  title: "Summary of Quarterly Grades · Momo Smart",
};
export const dynamic = "force-dynamic";

const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #quarterly, #quarterly * { visibility: visible !important; }
  #quarterly { position: absolute; left: 0; top: 0; width: 100%; }
  @page { size: portrait; margin: 10mm; }
}`;

/** One subject's term grades for the advisory class (the school's form). */
export default async function QuarterlyPage({
  searchParams,
}: {
  searchParams: Promise<{ s?: string }>;
}) {
  const { s: q } = await searchParams;
  const s = await api.advisory.summarySheet();
  const subject = s.columns.find((c) => c.key === q) ?? s.columns[0];
  const cell = "border border-slate-500 px-2 py-1";

  const males = s.learners.filter((l) => l.sex === "M");
  const females = s.learners.filter((l) => l.sex === "F");
  const others = s.learners.filter((l) => l.sex !== "M" && l.sex !== "F");
  let n = 0;
  const group = (label: string, list: typeof s.learners) =>
    list.length === 0 || !subject
      ? []
      : [
          <tr key={label} className="bg-slate-200">
            <td
              colSpan={8}
              className={`${cell} text-xs font-extrabold tracking-wider`}
            >
              {label}
            </td>
          </tr>,
          ...list.map((l) => {
            const x = l.subjects[subject.key];
            const g = x?.final ?? null;
            const fail = g !== null && g < 75;
            return (
              <tr key={l.id}>
                <td className={`${cell} w-8 text-center`}>{++n}</td>
                <td className={`${cell} whitespace-nowrap`}>{l.name}</td>
                {[0, 1, 2].map((i) => (
                  <td key={i} className={`${cell} text-center`}>
                    {x?.terms[i] ?? ""}
                  </td>
                ))}
                <td
                  className={`${cell} text-center font-extrabold ${fail ? "text-rose-700" : ""}`}
                >
                  {g ?? ""}
                </td>
                <td className={`${cell} text-center`}>
                  {g === null ? "" : descriptor(g)}
                </td>
                <td
                  className={`${cell} text-center font-bold ${fail ? "text-rose-700" : ""}`}
                >
                  {g === null ? "" : fail ? "FAILED" : "PASSED"}
                </td>
              </tr>
            );
          }),
        ];

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <style>{PRINT_CSS}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <Link
            href="/teacher/advisory"
            className="text-brand text-sm font-semibold hover:underline"
          >
            ← Advisory
          </Link>
          <h1 className="text-ink text-2xl font-extrabold">
            📋 Summary of Quarterly Grades
          </h1>
        </div>
        <PrintButton />
      </div>

      <div className="flex flex-wrap gap-2 text-sm font-semibold print:hidden">
        {s.columns.map((c) => (
          <Link
            key={c.key}
            href={`?s=${c.key}`}
            scroll={false}
            className={`rounded-lg px-3 py-1.5 ${c.key === subject?.key ? "bg-navy text-white" : "bg-canvas text-ink hover:bg-brand-soft"}`}
          >
            {c.short}
          </Link>
        ))}
      </div>

      <div
        id="quarterly"
        className="form-navy border-line overflow-x-auto rounded-2xl border bg-white p-4 text-sm text-slate-900"
      >
        <div className="min-w-[760px]">
          <p className="text-center text-2xl font-black">
            Summary of Quarterly Grades
          </p>
          <div className="mt-3 grid grid-cols-[auto_1fr_auto_1fr] items-center gap-x-2 gap-y-1.5">
            {[
              ["REGION", s.school?.region],
              ["DIVISION", s.school?.division],
              ["SCHOOL NAME", s.school?.name],
              ["SCHOOL ID", s.school?.depedId],
            ].map(([k, v]) => (
              <div key={k} className="contents">
                <span className="text-right font-extrabold">{k}</span>
                <span className="border border-slate-500 px-2 py-0.5 text-center">
                  {k === "REGION" || k === "DIVISION" || k === "SCHOOL ID" ? (
                    <SchoolInfoBox
                      field={
                        k === "REGION"
                          ? "region"
                          : k === "DIVISION"
                            ? "division"
                            : "depedId"
                      }
                      label={k}
                      value={v ?? ""}
                    />
                  ) : (
                    (v ?? "")
                  )}
                </span>
              </div>
            ))}
          </div>
          <table className="mt-3 w-full border-collapse">
            <thead className="text-xs font-bold">
              <tr>
                <th className={`${cell} text-base`} colSpan={2} rowSpan={3}>
                  LEARNERS&apos; NAMES
                </th>
                <th className={`${cell} text-left`} colSpan={3}>
                  GRADE &amp; SECTION:{" "}
                  <span className="font-normal">
                    {s.room.gradeLevel} - {s.room.name}
                  </span>
                </th>
                <th className={`${cell} text-left`} colSpan={3}>
                  SCHOOL YEAR:{" "}
                  <span className="font-normal">{s.schoolYear}</span>
                </th>
              </tr>
              <tr>
                <th className={`${cell} text-left`} colSpan={3}>
                  TEACHER:{" "}
                  <span className="font-normal">
                    {subject ? s.teachers[subject.key] : ""}
                  </span>
                </th>
                <th className={`${cell} text-left`} colSpan={3}>
                  SUBJECT:{" "}
                  <span className="font-normal">{subject?.name ?? ""}</span>
                </th>
              </tr>
              <tr>
                <th className={cell}>TERM 1</th>
                <th className={cell}>TERM 2</th>
                <th className={cell}>TERM 3</th>
                <th className={cell}>FINAL GRADE</th>
                <th className={cell}>DESCRIPTOR</th>
                <th className={cell}>REMARK</th>
              </tr>
            </thead>
            <tbody>
              {group("MALE", males)}
              {group("FEMALE", females)}
              {group("SEX NOT SET", others)}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
