import { type Metadata } from "next";
import Link from "next/link";

import { descriptor } from "~/server/lib/deped";
import { PrintButton } from "~/app/teacher/grades/student/[studentId]/print-button";
import { SchoolInfoBox } from "~/app/_components/school-info-box";
import { api } from "~/trpc/server";

export const metadata: Metadata = { title: "Summary sheet · Momo Smart" };
export const dynamic = "force-dynamic";

const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #summary, #summary * { visibility: visible !important; }
  #summary { position: absolute; left: 0; top: 0; width: 100%; }
  @page { size: landscape; margin: 10mm; }
}
@media screen {
  #summary { background: #0b2350; color: #e2e8f0; border-color: transparent; }
  #summary th, #summary td, #summary .border { border-color: rgba(255,255,255,0.14) !important; }
  #summary thead { background: transparent !important; color: #fff; }
  #summary .sum-grp { background: transparent !important; color: #cbd5e1; font-size: 10px; letter-spacing: .08em; }
  #summary tbody tr:hover { background: rgba(255,255,255,0.05); }
  #summary .text-rose-700 { color: #fda4af !important; }
  #summary .text-emerald-700 { color: #6ee7b7 !important; }
  #summary .text-muted { color: #94a3b8 !important; }
  #summary .border-slate-600 { border-color: rgba(255,255,255,0.4) !important; }
}`;

/** Descriptor colors on screen; plain text on paper. */
const BADGE: Record<string, string> = {
  Advancing: "bg-emerald-100 text-emerald-800",
  Benchmarking: "bg-sky-100 text-sky-800",
  Connecting: "bg-amber-100 text-amber-800",
  Developing: "bg-orange-100 text-orange-800",
  Emerging: "bg-rose-100 text-rose-800",
};

type Tab = "1" | "2" | "3" | "final";
const TABS: Array<{ id: Tab; label: string }> = [
  { id: "1", label: "Term 1" },
  { id: "2", label: "Term 2" },
  { id: "3", label: "Term 3" },
  { id: "final", label: "Final & Promotion" },
];

/** Every advisee's grades in every subject, with the general average. */
export default async function SummarySheetPage({
  searchParams,
}: {
  searchParams: Promise<{ t?: string }>;
}) {
  const { t: q } = await searchParams;
  const tab: Tab = q === "2" || q === "3" || q === "final" ? q : "1";
  const s = await api.advisory.summarySheet();

  const gradeOf = (
    x:
      | {
          terms: Array<number | null>;
          final: number | null;
          singleTerm: boolean;
        }
      | undefined,
  ) => {
    if (!x) return null;
    if (tab === "final") return x.final;
    // One-term subjects (TLE) have a single grade for the year.
    return x.singleTerm
      ? (x.terms[0] ?? null)
      : (x.terms[Number(tab) - 1] ?? null);
  };

  const rows = s.learners.map((l) => {
    const grades = s.columns.map((c) => gradeOf(l.subjects[c.key]));
    const have = grades.filter((g): g is number => g !== null);
    const complete = have.length === s.columns.length && have.length > 0;
    const ga = complete
      ? Math.round(have.reduce((a, b) => a + b, 0) / have.length)
      : null;
    const failed = have.filter((g) => g < 75).length;
    const lowest = have.length ? Math.min(...have) : null;
    const standing =
      ga === null
        ? failed > 0
          ? "Needs Remediation"
          : ""
        : tab === "final"
          ? failed === 0
            ? "Promoted"
            : failed <= 2
              ? "Summer Remedial Class"
              : "Retained"
          : failed === 0
            ? "Passed"
            : "Needs Remediation";
    const excellent =
      ga !== null && ga >= 90 && lowest !== null && lowest >= 80;
    return { ...l, grades, ga, failed, standing, excellent };
  });

  const gas = rows.map((r) => r.ga).filter((g): g is number => g !== null);
  const classGa = gas.length
    ? Math.round((gas.reduce((a, b) => a + b, 0) / gas.length) * 10) / 10
    : null;
  const males = rows.filter((r) => r.sex === "M");
  const females = rows.filter((r) => r.sex === "F");
  const others = rows.filter((r) => r.sex !== "M" && r.sex !== "F");
  const excellent = rows.filter((r) => r.excellent).length;
  const needHelp = rows.filter((r) => r.failed > 0).length;
  const tone = (g: number | null) =>
    g === null
      ? ""
      : g < 75
        ? "text-rose-700 font-bold"
        : g >= 90
          ? "text-emerald-700"
          : "";
  const label = TABS.find((x) => x.id === tab)!.label;

  const box = "border border-slate-500 px-1 py-1 text-center";
  const finalGa = (l: (typeof rows)[number]) => {
    const f = s.columns.map((c) => l.subjects[c.key]?.final ?? null);
    if (f.length === 0 || f.some((g) => g === null)) return null;
    return Math.round(f.reduce<number>((a, b) => a + (b ?? 0), 0) / f.length);
  };
  let m = 0;
  const sheetGroup = (name: string, list: typeof rows) =>
    list.length === 0
      ? []
      : [
          <tr key={name} className="sum-grp">
            <td className={box} />
            <td className={`${box} text-left font-bold`}>{name}</td>
            <td className={box} colSpan={s.columns.length * 4 + 1} />
          </tr>,
          ...list.map((r) => {
            const ga = finalGa(r);
            return (
              <tr key={r.id}>
                <td className={box}>{++m}</td>
                <td className={`${box} text-left whitespace-nowrap`}>
                  {r.name}
                </td>
                {s.columns.map((c) => {
                  const x = r.subjects[c.key];
                  return [
                    ...[0, 1, 2].map((i) => (
                      <td
                        key={`${c.key}-${i}`}
                        className={`${box} ${tone(x?.terms[i] ?? null)}`}
                      >
                        {x?.terms[i] ?? ""}
                      </td>
                    )),
                    <td
                      key={`${c.key}-f`}
                      className={`${box} font-bold ${tone(x?.final ?? null)}`}
                    >
                      {x?.final ?? ""}
                    </td>,
                  ];
                })}
                <td className={`${box} font-extrabold ${tone(ga)}`}>
                  {ga ?? ""}
                </td>
              </tr>
            );
          }),
        ];

  const cards = [
    { label: "Class general average", value: classGa ?? "—", sub: label },
    {
      label: "Learners",
      value: rows.length,
      sub: (
        <>
          <span className="text-sky-700">{males.length} Male</span> ·{" "}
          <span className="text-pink-700">{females.length} Female</span>
        </>
      ),
    },
    {
      label: "Academic excellence",
      value: excellent,
      sub: "GA 90+ and no grade below 80",
    },
    {
      label: "Below 75 in a subject",
      value: needHelp,
      sub: "need remediation",
      red: needHelp > 0,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <style>{PRINT_CSS}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <Link
            href="/teacher/advisory"
            className="text-brand text-sm font-semibold hover:underline"
          >
            ← Advisory
          </Link>
          <h1 className="text-ink text-2xl font-extrabold">📊 Summary sheet</h1>
          <p className="text-muted text-sm">
            Grade {s.room.gradeLevel} – {s.room.name}: every subject, the
            general average, and who needs help.
          </p>
        </div>
        <PrintButton />
      </div>

      <div className="flex flex-wrap gap-2 text-sm font-semibold print:hidden">
        {TABS.map((x) => (
          <Link
            key={x.id}
            href={`?t=${x.id}`}
            scroll={false}
            className={`rounded-lg px-3 py-1.5 ${x.id === tab ? "bg-navy text-white" : "bg-canvas text-ink hover:bg-brand-soft"}`}
          >
            {x.label}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 print:hidden">
        {cards.map((c) => (
          <div
            key={c.label}
            className="border-line bg-surface rounded-xl border p-3"
          >
            <p className="text-muted text-xs font-semibold">{c.label}</p>
            <p
              className={`text-2xl font-extrabold ${c.red ? "text-rose-700" : "text-ink"}`}
            >
              {c.value}
            </p>
            <p className="text-muted text-xs">{c.sub}</p>
          </div>
        ))}
      </div>

      <div
        id="summary"
        className="border-line overflow-x-auto rounded-2xl border bg-white p-4 text-[11px] text-slate-900"
      >
        <p className="text-center text-base font-black tracking-wide">
          {tab === "final"
            ? "FINAL GRADES AND GENERAL AVERAGE"
            : `CLASS SUMMARY - TERM ${tab}`}
        </p>
        <div className="mt-3 mb-3 grid min-w-[900px] grid-cols-[auto_1fr_auto_1fr_auto_1fr] items-center gap-x-2 gap-y-1.5">
          {[
            ["REGION", s.school?.region],
            ["DIVISION", s.school?.division],
            ["SCHOOL YEAR", s.schoolYear],
            ["SCHOOL NAME", s.school?.name],
            ["SCHOOL ID", s.school?.depedId],
            ["GRADE & SECTION", `Grade ${s.room.gradeLevel} – ${s.room.name}`],
            ...(tab === "final"
              ? []
              : [
                  ["ADVISER", s.adviser],
                  ["TERM", `Term ${tab}`],
                ]),
          ].map(([k, v]) => (
            <div key={k} className="contents">
              <span className="text-right font-bold">{k}</span>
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
        {rows.length === 0 ? (
          <p className="text-muted text-sm">
            No learners in your advisory class yet.
          </p>
        ) : tab !== "final" ? (
          <table className="min-w-[900px] border-collapse text-[12px]">
            <thead className="bg-slate-100 font-bold">
              <tr>
                <th className={box}>No.</th>
                <th className={`${box} text-left`}>LEARNER&apos;S NAME</th>
                <th className={box}>LRN</th>
                {s.columns.map((c) => (
                  <th key={c.key} className={box} title={c.name}>
                    {c.short}
                  </th>
                ))}
                <th className={box}>GEN. AVE.</th>
                <th className={box}>DESCRIPTOR</th>
              </tr>
            </thead>
            <tbody>
              {(
                [
                  ["MALE", males],
                  ["FEMALE", females],
                  ["SEX NOT SET", others],
                ] as const
              ).map(([name, list]) =>
                list.length === 0
                  ? null
                  : [
                      <tr key={name} className="sum-grp bg-slate-50">
                        <td
                          className={`${box} text-left font-bold`}
                          colSpan={s.columns.length + 5}
                        >
                          {name}
                        </td>
                      </tr>,
                      ...list.map((r, i) => (
                        <tr key={r.id}>
                          <td className={box}>{i + 1}</td>
                          <td className={`${box} text-left whitespace-nowrap`}>
                            {r.name}
                          </td>
                          <td className={box}>{r.lrn}</td>
                          {r.grades.map((g, k) => (
                            <td key={k} className={`${box} ${tone(g)}`}>
                              {g ?? ""}
                            </td>
                          ))}
                          <td className={`${box} font-extrabold ${tone(r.ga)}`}>
                            {r.ga ?? ""}
                          </td>
                          <td className={box}>
                            {r.ga === null ? (
                              ""
                            ) : (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold whitespace-nowrap print:bg-transparent print:p-0 ${BADGE[descriptor(r.ga)] ?? ""}`}
                              >
                                {descriptor(r.ga)}
                              </span>
                            )}
                          </td>
                        </tr>
                      )),
                    ],
              )}
            </tbody>
          </table>
        ) : (
          <table className="min-w-[900px] border-collapse">
            <thead className="font-bold">
              <tr>
                <th className={`${box} text-left`} colSpan={2}>
                  ADVISER: {s.adviser}
                </th>
                {s.columns.map((c) => (
                  <th key={c.key} className={box} colSpan={4} title={c.name}>
                    {c.short.toUpperCase()}
                  </th>
                ))}
                <th className={box} rowSpan={3}>
                  GEN. AVERAGE
                </th>
              </tr>
              <tr>
                <th className={box} colSpan={2} rowSpan={2}>
                  NAMES OF LEARNERS
                </th>
                {s.columns.map((c) => [
                  <th key={`${c.key}-q`} className={box} colSpan={3}>
                    TERM
                  </th>,
                  <th key={`${c.key}-f`} className={`${box} w-12`} rowSpan={2}>
                    FINAL GRADE
                  </th>,
                ])}
              </tr>
              <tr>
                {s.columns.map((c) =>
                  [1, 2, 3].map((t) => (
                    <th key={`${c.key}-${t}`} className={`${box} w-8`}>
                      {t}
                    </th>
                  )),
                )}
              </tr>
            </thead>
            <tbody>
              {sheetGroup("MALE", males)}
              {sheetGroup("FEMALE", females)}
              {sheetGroup("SEX NOT SET", others)}
            </tbody>
          </table>
        )}
        <div className="mt-8 grid max-w-md grid-cols-1 text-center">
          <p className="text-left">Prepared by:</p>
          <div className="mt-5 border-b border-slate-600 font-bold">
            {s.adviser}
          </div>
          <p>Class Adviser</p>
        </div>
        <p className="text-muted mt-2 text-xs print:hidden">
          Grades come from each subject teacher&apos;s class record in Momo.
          Blank = not in yet.
        </p>
      </div>
    </div>
  );
}
