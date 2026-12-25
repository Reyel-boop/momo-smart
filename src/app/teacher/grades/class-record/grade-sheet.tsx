"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { SchoolInfoBox } from "~/app/_components/school-info-box";
import { descriptor } from "~/server/lib/deped";
import { api, type RouterOutputs } from "~/trpc/react";

type Sheet = RouterOutputs["grading"]["gradeSheet"];
type Learner = Sheet["learners"][number];

const cell = "border border-slate-500 px-2 py-1";
/** Clean white sheet with a navy header on screen; plain form on paper. */
const SCREEN_CSS = `@media screen {
  #grade-sheet { background: #fff; color: #0f172a; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; box-shadow: 0 1px 3px rgba(15,23,42,.06); }
  #grade-sheet table { border-collapse: separate; border-spacing: 0; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
  #grade-sheet table th, #grade-sheet table td { border: 0 !important; border-right: 1px solid #eef2f7 !important; border-bottom: 1px solid #eef2f7 !important; }
  #grade-sheet thead th { background: #f1f5f9; color: #334155; }
  #grade-sheet thead tr:last-child th { background: #12275e; color: #fff; }
  #grade-sheet thead tr:last-child th .bg-slate-200 { background: rgba(255,255,255,.15) !important; color: #e2e8f0 !important; }
  #grade-sheet tbody .bg-slate-200 td, #grade-sheet tbody tr.bg-slate-200 td { background: #eff6ff !important; color: #1e3a8a; font-size: 11px; letter-spacing: .1em; }
  #grade-sheet tbody tr:hover td { background-color: #f0f9ff; }
  #grade-sheet .border-slate-500 { border-color: #e2e8f0 !important; border-radius: 8px; }
  #grade-sheet input { background: #fff; color: #0f172a !important; -webkit-text-fill-color: #0f172a; opacity: 1 !important; border-color: #e2e8f0 !important; }
  #grade-sheet input:focus { box-shadow: 0 0 0 2px #38bdf8; outline: none; }
  #grade-sheet input.bg-amber-50 { background: #fef3c7 !important; }
  #grade-sheet input:disabled { background: #f8fafc !important; }
}`;
/** Descriptor colors on screen; plain text on paper. */
const BADGE: Record<string, string> = {
  Advancing: "bg-emerald-100 text-emerald-800",
  Benchmarking: "bg-sky-100 text-sky-800",
  Connecting: "bg-amber-100 text-amber-800",
  Developing: "bg-orange-100 text-orange-800",
  Emerging: "bg-rose-100 text-rose-800",
};

/** Final grade: the average of the term grades, once all are in. */
function finalOf(l: Learner) {
  const g = l.grades.map((x) => x.grade);
  if (g.some((x) => x === null)) return null;
  return Math.round(g.reduce<number>((a, b) => a + (b ?? 0), 0) / g.length);
}

/**
 * Every learner's term grades side by side, Male then Female. Momo fills
 * them from the class record; type over any grade (60–100) and it saves on
 * its own. Clear a box to go back to Momo's grade.
 */
export function GradeSheet({
  sectionId,
  s,
  openTerms,
  scheduled,
}: {
  sectionId: string;
  s: Sheet;
  /** Terms 1–3 the admin's schedule lets the teacher type now. */
  openTerms: boolean[];
  scheduled: boolean;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const save = api.grading.setCellScore.useMutation({
    onMutate: () => setSaving((n) => n + 1),
    onSettled: () => {
      setSaving((n) => n - 1);
      router.refresh();
    },
    onError: (e) => setError(e.message),
    onSuccess: () => setError(null),
  });

  const terms = [1, 2, 3];
  const now = s.singleTerm ? s.classTerm : s.currentTerm;
  const males = s.learners.filter((l) => l.sex === "M");
  const females = s.learners.filter((l) => l.sex === "F");
  const others = s.learners.filter((l) => l.sex !== "M" && l.sex !== "F");
  const inNow = s.learners
    .map((l) => l.grades[now - 1]?.grade ?? null)
    .filter((g): g is number => g !== null);
  const average = inNow.length
    ? Math.round((inNow.reduce((a, b) => a + b, 0) / inNow.length) * 10) / 10
    : null;
  const failing = inNow.filter((g) => g < 75).length;

  const open = (t: number) =>
    (!s.singleTerm || t === s.classTerm) && (openTerms[t - 1] ?? true);

  const commit = (l: Learner, t: number) => {
    const key = `${l.id}:${t}`;
    const text = draft[key];
    if (text === undefined) return;
    const shown = l.grades[t - 1]?.grade ?? null;
    if (text.trim() === "") {
      if (l.grades[t - 1]?.typed)
        save.mutate({
          sectionId,
          studentId: l.id,
          columnId: `grade:${t}`,
          score: null,
        });
    } else {
      const n = Number(text);
      if (!Number.isInteger(n) || n < 60 || n > 100) {
        setError("A grade is a whole number from 60 to 100.");
        return;
      }
      if (n !== shown)
        save.mutate({
          sectionId,
          studentId: l.id,
          columnId: `grade:${t}`,
          score: n,
        });
    }
    setDraft((d) => {
      const next = { ...d };
      delete next[key];
      return next;
    });
  };

  let n = 0;
  const rows = (list: Learner[]) =>
    list.map((l) => {
      const fin = s.singleTerm ? null : finalOf(l);
      return (
        <tr key={l.id}>
          <td className={`${cell} text-center text-slate-500`}>{++n}</td>
          <td className={`${cell} font-semibold whitespace-nowrap`}>
            {l.name}
          </td>
          {terms.map((t) => {
            const key = `${l.id}:${t}`;
            const g = l.grades[t - 1];
            const value = draft[key] ?? (g?.grade ?? "").toString();
            const num = Number(value);
            const low = value !== "" && num < 75;
            return (
              <td key={t} className={`${cell} text-center`}>
                <input
                  inputMode="numeric"
                  disabled={!open(t)}
                  value={value}
                  data-cell={key}
                  aria-label={`Term ${t} grade, ${l.name}`}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      [key]: e.target.value.replace(/[^0-9]/g, "").slice(0, 3),
                    }))
                  }
                  onBlur={() => commit(l, t)}
                  onKeyDown={(e) => {
                    if (
                      e.key !== "Enter" &&
                      e.key !== "ArrowDown" &&
                      e.key !== "ArrowUp"
                    )
                      return;
                    e.preventDefault();
                    const all = [
                      ...document.querySelectorAll<HTMLInputElement>(
                        `input[data-cell$=":${t}"]`,
                      ),
                    ];
                    const i = all.indexOf(e.currentTarget);
                    all[e.key === "ArrowUp" ? i - 1 : i + 1]?.focus();
                    if (!all[e.key === "ArrowUp" ? i - 1 : i + 1])
                      e.currentTarget.blur();
                  }}
                  className={`w-16 rounded-lg border px-2 py-1 text-center font-bold ${
                    low
                      ? "border-rose-400 text-rose-700"
                      : "border-slate-300 text-emerald-700"
                  } ${g?.typed ? "bg-amber-50" : "bg-white"} disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500`}
                />
              </td>
            );
          })}
          {(() => {
            const g = s.singleTerm
              ? (l.grades[s.classTerm - 1]?.grade ?? null)
              : fin;
            return [
              <td
                key="f"
                className={`${cell} text-center font-extrabold ${g !== null && g < 75 ? "text-rose-700" : "text-slate-900"}`}
              >
                {g ?? ""}
              </td>,
              <td key="d" className={`${cell} text-center`}>
                {g === null ? (
                  ""
                ) : (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap print:bg-transparent print:p-0 ${BADGE[descriptor(g)] ?? ""}`}
                  >
                    {descriptor(g)}
                  </span>
                )}
              </td>,
              <td
                key="r"
                className={`${cell} text-center font-bold ${g !== null && g < 75 ? "text-rose-700" : ""}`}
              >
                {g === null ? "" : g < 75 ? "FAILED" : "PASSED"}
              </td>,
            ];
          })()}
        </tr>
      );
    });

  const span = 2 + terms.length + 3;
  const group = (label: string, list: Learner[]) =>
    list.length === 0
      ? []
      : [
          <tr key={label} className="bg-slate-200">
            <td
              colSpan={span}
              className={`${cell} text-xs font-extrabold tracking-wider text-slate-800`}
            >
              {label}
            </td>
          </tr>,
          ...rows(list),
        ];

  const entered = inNow.length;
  const cards = [
    {
      label: "Class average",
      value: average ?? "—",
      sub: `Term ${now}`,
    },
    {
      label: "Learners",
      value: s.learners.length,
      sub: (
        <>
          <span className="text-sky-700">{males.length} Male</span> ·{" "}
          <span className="text-pink-700">{females.length} Female</span>
        </>
      ),
    },
    {
      label: "Failing",
      value: failing,
      sub: "below 75",
      tone: failing > 0 ? "text-rose-700" : "",
    },
    {
      label: "Grades in",
      value: `${s.learners.length ? Math.round((entered / s.learners.length) * 100) : 0}%`,
      sub: `${entered} of ${s.learners.length} · Term ${now}`,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="border-line rounded-xl border p-3">
            <p className="text-muted text-xs font-semibold">{c.label}</p>
            <p className={`text-2xl font-extrabold ${c.tone ?? "text-ink"}`}>
              {c.value}
            </p>
            <p className="text-muted text-xs">{c.sub}</p>
          </div>
        ))}
      </div>

      <style dangerouslySetInnerHTML={{ __html: SCREEN_CSS }} />
      <div
        id="grade-sheet"
        className="overflow-x-auto bg-white p-3 text-slate-900"
      >
        <div className="min-w-[760px]">
          <p className="text-center text-2xl font-black">
            Summary of Quarterly Grades
          </p>
          <div className="mt-3 grid grid-cols-[auto_1fr_auto_1fr] items-center gap-x-2 gap-y-1.5 text-sm">
            {[
              ["REGION", s.school.region],
              ["DIVISION", s.school.division],
              ["SCHOOL NAME", s.school.name],
              ["SCHOOL ID", s.school.depedId],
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
          <table className="mt-3 w-full border-collapse text-sm">
            <thead className="text-xs font-bold">
              <tr>
                <th className={`${cell} text-base`} colSpan={2} rowSpan={3}>
                  LEARNERS&apos; NAMES
                </th>
                <th className={`${cell} text-left`} colSpan={3}>
                  GRADE &amp; SECTION:{" "}
                  <span className="font-normal">
                    {s.gradeLevel} - {s.section}
                  </span>
                </th>
                <th className={`${cell} text-left`} colSpan={3}>
                  SCHOOL YEAR:{" "}
                  <span className="font-normal">{s.schoolYear}</span>
                </th>
              </tr>
              <tr>
                <th className={`${cell} text-left`} colSpan={3}>
                  TEACHER: <span className="font-normal">{s.teacher}</span>
                </th>
                <th className={`${cell} text-left`} colSpan={3}>
                  SUBJECT: <span className="font-normal">{s.course}</span>
                </th>
              </tr>
              <tr>
                {terms.map((t) => (
                  <th key={t} className={`${cell} whitespace-nowrap`}>
                    {`TERM ${t}`}
                    {scheduled && (!s.singleTerm || t === s.classTerm) ? (
                      <span
                        className={`ml-1 rounded px-1.5 text-[10px] print:hidden ${open(t) ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}
                      >
                        {open(t) ? "Open" : "Closed"}
                      </span>
                    ) : null}
                  </th>
                ))}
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

          <p className="mt-6 text-center text-lg font-black">
            MEAN PERCENTAGE SCORE (MPS) – TERM EXAM
          </p>
          <p className="text-center text-xs">MPS = Mean ÷ No. of items × 100</p>
          <table className="mt-2 w-full border-collapse text-center text-sm">
            <thead className="text-xs font-bold">
              <tr>
                {[
                  "TERM",
                  "SEX",
                  "NO. OF LEARNERS",
                  "NO. OF TEST TAKERS",
                  "TOTAL SCORE",
                  "NO. OF ITEMS",
                  "MEAN",
                  "MPS",
                  "MASTERY LEVEL",
                ].map((h) => (
                  <th key={h} className={cell}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {terms
                .filter((t) => !s.singleTerm || t === s.classTerm)
                .map((t) => {
                  const m = s.mps[t - 1];
                  if (!m)
                    return (
                      <tr key={t}>
                        <td className={`${cell} font-bold`}>TERM {t}</td>
                        <td className={`${cell} text-slate-500`} colSpan={8}>
                          No term exam with a perfect score yet.
                        </td>
                      </tr>
                    );
                  return m.rows.map((x, i) => (
                    <tr
                      key={`${t}-${x.label}`}
                      className={x.label === "Total" ? "font-bold" : ""}
                    >
                      {i === 0 && (
                        <td className={`${cell} font-bold`} rowSpan={3}>
                          TERM {t}
                        </td>
                      )}
                      <td className={`${cell} text-left`}>{x.label}</td>
                      <td className={cell}>{x.learners}</td>
                      <td className={cell}>{x.takers}</td>
                      <td className={cell}>{x.takers ? x.total : ""}</td>
                      <td className={cell}>{x.items}</td>
                      <td className={cell}>{x.mean ?? ""}</td>
                      <td className={`${cell} font-bold`}>{x.mps ?? ""}</td>
                      <td className={`${cell} text-xs`}>{x.level ?? ""}</td>
                    </tr>
                  ));
                })}
            </tbody>
          </table>
        </div>
      </div>

      <p
        className={`text-sm font-semibold ${error ? "text-rose-700" : "text-slate-600"}`}
      >
        {error
          ? `⚠️ ${error}`
          : saving > 0
            ? "Saving…"
            : "✓ All changes saved."}
        <span className="text-muted ml-2 font-normal">
          Yellow box = a grade you typed. Clear it to use Momo&apos;s grade.
        </span>
      </p>
    </div>
  );
}
