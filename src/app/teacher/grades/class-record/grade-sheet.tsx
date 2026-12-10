"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api, type RouterOutputs } from "~/trpc/react";

type Sheet = RouterOutputs["grading"]["gradeSheet"];
type Learner = Sheet["learners"][number];

const cell = "border border-slate-300 px-2 py-1.5";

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

  const terms = s.singleTerm ? [1] : [1, 2, 3];
  const now = s.singleTerm ? 1 : s.currentTerm;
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

  // One-term subjects (TLE) are open while any term is open.
  const open = (t: number) =>
    s.singleTerm ? openTerms.some(Boolean) : (openTerms[t - 1] ?? true);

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
          {!s.singleTerm && (
            <td
              className={`${cell} text-center font-extrabold ${fin !== null && fin < 75 ? "text-rose-700" : "text-slate-800"}`}
            >
              {fin ?? ""}
            </td>
          )}
          <td
            className={`${cell} text-center text-xs font-bold ${(() => {
              const g = s.singleTerm ? l.grades[0]?.grade : fin;
              return g === null || g === undefined
                ? ""
                : g < 75
                  ? "text-rose-700"
                  : "text-emerald-700";
            })()}`}
          >
            {(() => {
              const g = s.singleTerm ? l.grades[0]?.grade : fin;
              return g === null || g === undefined
                ? ""
                : g < 75
                  ? "Failed"
                  : "Passed";
            })()}
          </td>
        </tr>
      );
    });

  const span = 3 + terms.length + (s.singleTerm ? 0 : 1);
  const group = (label: string, list: Learner[]) =>
    list.length === 0
      ? []
      : [
          <tr key={label} className="bg-slate-100">
            <td
              colSpan={span}
              className="px-3 py-1.5 text-xs font-extrabold tracking-wider text-slate-700"
            >
              {label} ({list.length})
            </td>
          </tr>,
          ...rows(list),
        ];

  const entered = inNow.length;
  const cards = [
    {
      label: "Class average",
      value: average ?? "—",
      sub: s.singleTerm ? "this class" : `Term ${now}`,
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
      sub: `${entered} of ${s.learners.length}${s.singleTerm ? "" : ` · Term ${now}`}`,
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

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm text-slate-900">
          <thead className="bg-slate-50 text-xs font-bold text-slate-700">
            <tr>
              <th className={`${cell} w-10`}>#</th>
              <th className={`${cell} text-left`}>Learner name</th>
              {terms.map((t) => (
                <th key={t} className={`${cell} whitespace-nowrap`}>
                  {s.singleTerm ? "Grade" : `Term ${t}`}
                  {scheduled ? (
                    <span
                      className={`ml-1 rounded px-1.5 text-[10px] ${open(t) ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}
                    >
                      {open(t) ? "Open" : "Closed"}
                    </span>
                  ) : (
                    !s.singleTerm &&
                    t === now && (
                      <span className="ml-1 rounded bg-emerald-100 px-1.5 text-[10px] text-emerald-800">
                        Now
                      </span>
                    )
                  )}
                </th>
              ))}
              {!s.singleTerm && <th className={cell}>Final</th>}
              <th className={cell}>Remarks</th>
            </tr>
          </thead>
          <tbody>
            {group("MALE", males)}
            {group("FEMALE", females)}
            {group("SEX NOT SET", others)}
          </tbody>
        </table>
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
