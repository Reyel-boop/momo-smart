import { type Metadata } from "next";
import Link from "next/link";

import { PrintButton } from "~/app/teacher/grades/student/[studentId]/print-button";
import { api } from "~/trpc/server";

export const metadata: Metadata = { title: "Summary sheet · Momo Smart" };
export const dynamic = "force-dynamic";

const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #summary, #summary * { visibility: visible !important; }
  #summary { position: absolute; left: 0; top: 0; width: 100%; }
  @page { size: landscape; margin: 10mm; }
}`;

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
    x: { terms: Array<number | null>; final: number | null; singleTerm: boolean } | undefined,
  ) => {
    if (!x) return null;
    if (tab === "final") return x.final;
    // One-term subjects (TLE) have a single grade for the year.
    return x.singleTerm ? (x.terms[0] ?? null) : (x.terms[Number(tab) - 1] ?? null);
  };

  const rows = s.learners.map((l) => {
    const grades = s.columns.map((c) => gradeOf(l.subjects[c.key]));
    const have = grades.filter((g): g is number => g !== null);
    const complete = have.length === s.columns.length && have.length > 0;
    const ga = complete ? Math.round(have.reduce((a, b) => a + b, 0) / have.length) : null;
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
    const excellent = ga !== null && ga >= 90 && lowest !== null && lowest >= 80;
    return { ...l, grades, ga, failed, standing, excellent };
  });

  const gas = rows.map((r) => r.ga).filter((g): g is number => g !== null);
  const classGa = gas.length ? Math.round((gas.reduce((a, b) => a + b, 0) / gas.length) * 10) / 10 : null;
  const males = rows.filter((r) => r.sex === "M");
  const females = rows.filter((r) => r.sex === "F");
  const others = rows.filter((r) => r.sex !== "M" && r.sex !== "F");
  const excellent = rows.filter((r) => r.excellent).length;
  const needHelp = rows.filter((r) => r.failed > 0).length;
  const cell = "border border-slate-300 px-2 py-1.5 text-center";
  const tone = (g: number | null) => (g === null ? "" : g < 75 ? "text-rose-700 font-bold" : g >= 90 ? "text-emerald-700" : "");
  const label = TABS.find((x) => x.id === tab)!.label;

  let n = 0;
  const group = (name: string, list: typeof rows) =>
    list.length === 0
      ? []
      : [
          <tr key={name} className="bg-slate-100">
            <td colSpan={s.columns.length + 4} className="px-3 py-1.5 text-left text-xs font-extrabold tracking-wider text-slate-700">
              {name} ({list.length})
            </td>
          </tr>,
          ...list.map((r) => (
            <tr key={r.id}>
              <td className={`${cell} text-slate-500`}>{++n}</td>
              <td className={`${cell} text-left font-semibold whitespace-nowrap`}>{r.name}</td>
              {r.grades.map((g, i) => (
                <td key={s.columns[i]!.key} className={`${cell} ${tone(g)}`}>
                  {g ?? ""}
                </td>
              ))}
              <td className={`${cell} bg-sky-50 font-extrabold ${r.ga !== null && r.ga < 75 ? "text-rose-700" : "text-sky-800"}`}>
                {r.ga ?? ""}
              </td>
              <td
                className={`${cell} text-xs font-bold whitespace-nowrap ${
                  r.failed > 0 ? "text-rose-700" : "text-emerald-700"
                }`}
              >
                {r.standing}
                {r.excellent && <span className="ml-1">🏅</span>}
              </td>
            </tr>
          )),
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
    { label: "Academic excellence", value: excellent, sub: "GA 90+ and no grade below 80" },
    { label: "Below 75 in a subject", value: needHelp, sub: "need remediation", red: needHelp > 0 },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <style>{PRINT_CSS}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <Link href="/teacher/advisory" className="text-brand text-sm font-semibold hover:underline">
            ← Advisory
          </Link>
          <h1 className="text-ink text-2xl font-extrabold">📊 Summary sheet</h1>
          <p className="text-muted text-sm">
            Grade {s.room.gradeLevel} – {s.room.name}: every subject, the general average, and who needs help.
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
          <div key={c.label} className="border-line bg-surface rounded-xl border p-3">
            <p className="text-muted text-xs font-semibold">{c.label}</p>
            <p className={`text-2xl font-extrabold ${c.red ? "text-rose-700" : "text-ink"}`}>{c.value}</p>
            <p className="text-muted text-xs">{c.sub}</p>
          </div>
        ))}
      </div>

      <div id="summary" className="border-line overflow-x-auto rounded-2xl border bg-white p-4 text-slate-900">
        <p className="mb-2 text-center text-sm font-extrabold">
          SUMMARY SHEET · Grade {s.room.gradeLevel} – {s.room.name} · {label}
        </p>
        {rows.length === 0 ? (
          <p className="text-muted text-sm">No learners in your advisory class yet.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead className="bg-slate-50 text-xs font-bold text-slate-700">
              <tr>
                <th className={`${cell} w-10`}>#</th>
                <th className={`${cell} text-left`}>Learner name</th>
                {s.columns.map((c) => (
                  <th key={c.key} className={cell} title={c.name}>
                    {c.short}
                  </th>
                ))}
                <th className={`${cell} bg-sky-50 text-sky-800`}>Gen. Avg</th>
                <th className={cell}>{tab === "final" ? "Action" : "Standing"}</th>
              </tr>
            </thead>
            <tbody>
              {group("MALE", males)}
              {group("FEMALE", females)}
              {group("SEX NOT SET", others)}
            </tbody>
          </table>
        )}
        <p className="text-muted mt-2 text-xs print:hidden">
          Grades come from each subject teacher&apos;s class record in Momo. Blank = not in yet. TLE has one grade for the
          whole year.
        </p>
      </div>
    </div>
  );
}
