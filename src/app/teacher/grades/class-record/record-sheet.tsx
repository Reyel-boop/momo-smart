"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { classRecord } from "~/server/lib/class-record";
import { api } from "~/trpc/react";

type Data = Awaited<ReturnType<typeof classRecord>>;
type Comp = "WW" | "PT" | "QA";

const cell = "border border-slate-500 px-1 py-0.5 text-center";
const NAMES = {
  WW: "WRITTEN WORKS",
  PT: "PERFORMANCE TASKS",
  QA: "EXAMS",
} as const;
const COMPS = ["WW", "PT", "QA"] as const;
const ADD: Record<Comp, { button: string; name: string }> = {
  WW: { button: "+ Quiz / Written Work", name: "Quiz" },
  PT: { button: "+ Performance Task", name: "PT" },
  QA: { button: "+ Exam", name: "Exam" },
};

const show = (v: number | null | undefined) =>
  v === null || v === undefined
    ? ""
    : Number.isInteger(v)
      ? String(v)
      : v.toFixed(1);

/**
 * The DepEd class record, in its usual format, where the teacher types
 * scores straight into the boxes (no files). Momo's own scores (games,
 * Reviewer, Exam) fill in by themselves; the teacher's columns are white
 * boxes. Totals, PS, WS and grades update after each score is saved, and
 * learners below 75 are marked red.
 */
export function RecordSheet({ sectionId, r }: { sectionId: string; r: Data }) {
  const router = useRouter();
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState<Comp | null>(null);
  const [title, setTitle] = useState("");
  const [max, setMax] = useState("");

  const done = () => {
    setBusy((n) => n - 1);
    router.refresh();
  };
  const save = api.grading.setManualScore.useMutation({
    onSettled: done,
    onError: (e) => setError(e.message),
  });
  const typeOver = api.grading.setCellScore.useMutation({
    onSettled: done,
    onError: (e) => setError(e.message),
  });
  const add = api.grading.addManualItem.useMutation({
    onSettled: done,
    onSuccess: () => {
      setAdding(null);
      setMax("");
    },
    onError: (e) => setError(e.message),
  });
  const remove = api.grading.deleteManualItem.useMutation({
    onSettled: done,
    onError: (e) => setError(e.message),
  });

  const groups = [
    { label: "MALE", rows: r.learners.filter((l) => l.sex === "M") },
    { label: "FEMALE", rows: r.learners.filter((l) => l.sex === "F") },
    {
      label: "SEX NOT SET",
      rows: r.learners.filter((l) => l.sex !== "M" && l.sex !== "F"),
    },
  ].filter((g) => g.rows.length);
  const order = groups.flatMap((g) => g.rows);
  const failing = order.filter((l) => l.grade !== null && l.grade < 75);
  const highest = (c: Comp) => r.columns[c].reduce((s, x) => s + x.possible, 0);
  const width = 2 + COMPS.reduce((s, c) => s + r.columns[c].length + 3, 0) + 2;

  const startAdd = (c: Comp) => {
    setAdding(c);
    setTitle(
      `${ADD[c].name} ${r.columns[c].filter((x) => x.manual).length + 1}`,
    );
    setMax("");
    setError(null);
  };

  const commit = (
    input: HTMLInputElement,
    col: { id: string; possible: number; manual?: boolean },
    studentId: string,
    old: number | null,
    typed: boolean,
  ) => {
    const possible = col.possible;
    const text = input.value.trim();
    const score = text === "" ? null : Number(text);
    if (
      score !== null &&
      (!Number.isFinite(score) || score < 0 || score > possible)
    ) {
      input.classList.add("bg-rose-100");
      setError(`Scores for this column go from 0 to ${possible}.`);
      return;
    }
    input.classList.remove("bg-rose-100");
    if (score === old && (col.manual || typed || score !== null)) return;
    if (!col.manual && score === null && !typed) return;
    setError(null);
    setBusy((n) => n + 1);
    if (col.manual) save.mutate({ itemId: col.id, studentId, score });
    // Momo's columns: a typed score replaces Momo's; clearing brings it back.
    else typeOver.mutate({ sectionId, studentId, columnId: col.id, score });
  };

  // Enter goes down to the next learner, like a spreadsheet.
  const move = (
    e: React.KeyboardEvent<HTMLInputElement>,
    row: number,
    col: string,
  ) => {
    if (e.key !== "Enter" && e.key !== "ArrowDown" && e.key !== "ArrowUp")
      return;
    e.preventDefault();
    const next = document.querySelector<HTMLInputElement>(
      `input[data-col="${col}"][data-row="${row + (e.key === "ArrowUp" ? -1 : 1)}"]`,
    );
    if (next) {
      next.focus();
      next.select();
    } else e.currentTarget.blur();
  };

  let n = 0;
  return (
    <>
      <div className="space-y-3 print:hidden">
        {failing.length > 0 ? (
          <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900">
            <p className="font-extrabold">
              🔴 {failing.length} learner
              {failing.length === 1 ? " is" : "s are"} failing (below 75) this{" "}
              {r.singleTerm ? "subject" : "term"}:
            </p>
            <p className="mt-1">
              {failing.map((l, i) => (
                <span key={l.id}>
                  {i > 0 && ", "}
                  <b>{r.formalNames[l.id] ?? l.name}</b> ({show(l.grade)})
                </span>
              ))}
            </p>
          </div>
        ) : (
          order.some((l) => l.grade !== null) && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
              ✅ No failing learners right now.
            </div>
          )
        )}

        <div className="border-line bg-surface flex flex-wrap items-center gap-2 rounded-xl border px-4 py-3 text-sm">
          <span className="text-ink font-bold">Add a column:</span>
          {COMPS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => startAdd(c)}
              className={`rounded-lg px-3 py-1.5 font-bold transition ${adding === c ? "bg-navy text-white" : "bg-canvas text-ink hover:bg-brand-soft"}`}
            >
              {ADD[c].button}
            </button>
          ))}
          <span className="text-muted ml-auto text-xs">
            {busy > 0
              ? "Saving…"
              : "Type a score in any box, then press Enter. It saves by itself. Clear a box Momo filled to use Momo's score again."}
          </span>
          {adding && (
            <form
              className="flex w-full flex-wrap items-end gap-2 pt-2"
              onSubmit={(e) => {
                e.preventDefault();
                const m = Number(max);
                if (!title.trim() || !(m > 0)) {
                  setError("Type a name and the perfect score.");
                  return;
                }
                setBusy((x) => x + 1);
                add.mutate({
                  sectionId,
                  title: title.trim(),
                  component: adding,
                  term: r.term,
                  maxPoints: m,
                });
              }}
            >
              <label className="text-xs font-semibold">
                Name
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="border-line mt-1 block w-44 rounded-lg border px-2 py-1.5 text-sm"
                />
              </label>
              <label className="text-xs font-semibold">
                Perfect score
                <input
                  value={max}
                  onChange={(e) => setMax(e.target.value)}
                  inputMode="decimal"
                  autoFocus
                  placeholder="e.g. 20"
                  className="border-line mt-1 block w-28 rounded-lg border px-2 py-1.5 text-sm"
                />
              </label>
              <button
                type="submit"
                disabled={add.isPending}
                className="bg-navy rounded-lg px-4 py-2 font-bold text-white disabled:opacity-60"
              >
                Add column
              </button>
              <button
                type="button"
                onClick={() => setAdding(null)}
                className="text-muted px-2 py-2 font-semibold"
              >
                Cancel
              </button>
            </form>
          )}
          {error && (
            <p className="w-full font-semibold text-rose-700">{error}</p>
          )}
        </div>
      </div>

      <table className="border-collapse">
        <thead>
          <tr className="bg-slate-100">
            <th className={cell} rowSpan={3}>
              #
            </th>
            <th className={`${cell} min-w-[150px]`} rowSpan={3}>
              LEARNERS&apos; NAMES
            </th>
            {COMPS.map((c) => (
              <th key={c} className={cell} colSpan={r.columns[c].length + 3}>
                {NAMES[c]} ({r.weights[c]}%)
              </th>
            ))}
            <th className={cell} rowSpan={3}>
              Initial Grade
            </th>
            <th className={cell} rowSpan={3}>
              Term Grade
            </th>
            <th className={`${cell} print:hidden`} rowSpan={3}>
              Remarks
            </th>
          </tr>
          <tr className="bg-slate-100">
            {COMPS.map((c) => [
              ...r.columns[c].map((col) => (
                <th
                  key={col.id}
                  className={`${cell} max-w-[70px] font-semibold`}
                  title={col.title}
                >
                  <span className="block truncate">{col.title}</span>
                  {col.manual && (
                    <button
                      type="button"
                      className="text-[8px] font-bold text-rose-700 hover:underline print:hidden"
                      onClick={() => {
                        if (
                          !confirm(
                            `Remove the column "${col.title}" and its scores?`,
                          )
                        )
                          return;
                        setBusy((x) => x + 1);
                        remove.mutate({ itemId: col.id });
                      }}
                    >
                      remove
                    </button>
                  )}
                </th>
              )),
              <th key={`${c}-t`} className={cell}>
                Total
              </th>,
              <th key={`${c}-ps`} className={cell}>
                PS
              </th>,
              <th key={`${c}-ws`} className={cell}>
                WS
              </th>,
            ])}
          </tr>
          <tr className="bg-slate-50">
            {COMPS.map((c) => [
              ...r.columns[c].map((col) => (
                <th key={col.id} className={cell}>
                  {show(col.possible)}
                </th>
              )),
              <th key={`${c}-t`} className={cell}>
                {show(highest(c))}
              </th>,
              <th key={`${c}-ps`} className={cell}>
                100
              </th>,
              <th key={`${c}-ws`} className={cell}>
                {r.weights[c]}%
              </th>,
            ])}
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => [
            <tr key={g.label} className="bg-slate-200 font-bold">
              <td className={cell} />
              <td className={`${cell} text-left`} colSpan={width - 1}>
                {g.label}
              </td>
            </tr>,
            ...g.rows.map((l) => {
              const row = order.indexOf(l);
              const fail = l.grade !== null && l.grade < 75;
              return (
                <tr key={l.id} className={fail ? "bg-rose-50" : ""}>
                  <td className={cell}>{++n}</td>
                  <td
                    className={`${cell} text-left whitespace-nowrap ${fail ? "font-bold text-rose-700" : ""}`}
                  >
                    {l.name}
                  </td>
                  {COMPS.map((c) => [
                    ...r.columns[c].map((col) => {
                      const typed = l.typed.includes(col.id);
                      return (
                        <td
                          key={col.id}
                          className={`${cell} p-0`}
                          title={
                            col.manual
                              ? undefined
                              : typed
                                ? "You typed this. Clear it to use Momo's score again."
                                : "From Momo. Type a score to change it."
                          }
                        >
                          <input
                            key={`${col.id}-${show(l.cells[col.id])}-${typed}`}
                            data-row={row}
                            data-col={col.id}
                            defaultValue={show(l.cells[col.id])}
                            inputMode="decimal"
                            aria-label={`${col.title}, ${l.name}`}
                            onFocus={(e) => e.currentTarget.select()}
                            onKeyDown={(e) => move(e, row, col.id)}
                            onBlur={(e) =>
                              commit(
                                e.currentTarget,
                                col,
                                l.id,
                                l.cells[col.id] ?? null,
                                typed,
                              )
                            }
                            className={`w-10 px-0.5 py-0.5 text-center outline-none focus:bg-amber-100 focus:ring-2 focus:ring-amber-400 print:w-auto print:bg-transparent ${
                              col.manual
                                ? "bg-white"
                                : typed
                                  ? "bg-amber-50 font-semibold"
                                  : "bg-slate-50"
                            }`}
                          />
                        </td>
                      );
                    }),
                    <td key={`${c}-t`} className={`${cell} font-semibold`}>
                      {l.totals[c].possible ? show(l.totals[c].score) : ""}
                    </td>,
                    <td key={`${c}-ps`} className={cell}>
                      {show(l.totals[c].ps)}
                    </td>,
                    <td key={`${c}-ws`} className={`${cell} font-semibold`}>
                      {show(l.totals[c].ws)}
                    </td>,
                  ])}
                  <td className={`${cell} font-semibold`}>{show(l.initial)}</td>
                  <td
                    className={`${cell} font-black ${fail ? "text-rose-700" : ""}`}
                  >
                    {show(l.grade)}
                  </td>
                  <td
                    className={`${cell} font-bold whitespace-nowrap print:hidden ${fail ? "text-rose-700" : "text-emerald-700"}`}
                  >
                    {l.grade === null ? "" : fail ? "FAILING" : "Passing"}
                  </td>
                </tr>
              );
            }),
          ])}
        </tbody>
      </table>
    </>
  );
}
