"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import type { classRecord } from "~/server/lib/class-record";
import { retryDelay, retryNetwork } from "~/lib/retry";
import { SchoolInfoBox } from "~/app/_components/school-info-box";
import { descriptor } from "~/server/lib/deped";
import { api } from "~/trpc/react";

type Data = Awaited<ReturnType<typeof classRecord>>;
type Comp = "WW" | "PT" | "QA";

const cell = "border border-slate-400 px-1.5 py-1 text-center";
const NAMES = {
  WW: "WRITTEN WORKS",
  PT: "PERFORMANCE TASKS",
  QA: "EXAMS",
} as const;
const COMPS = ["WW", "PT", "QA"] as const;
/** Descriptor colors, easy to scan; plain text on paper. */
const BADGE: Record<string, string> = {
  Advancing: "bg-emerald-100 text-emerald-800",
  Benchmarking: "bg-sky-100 text-sky-800",
  Connecting: "bg-amber-100 text-amber-800",
  Developing: "bg-orange-100 text-orange-800",
  Emerging: "bg-rose-100 text-rose-800",
};
/** On screen: a clean white sheet with a navy header. On paper: plain DepEd form. */
const SCREEN_CSS = `@media screen {
  .cr-clean { background: #fff; color: #0f172a; border: 1px solid #e2e8f0; border-radius: 16px; padding: 20px; width: max-content; min-width: 100%; box-shadow: 0 1px 3px rgba(15,23,42,.06); }
  .cr-clean table { border-collapse: separate; border-spacing: 0; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
  .cr-clean table th, .cr-clean table td { border: 0 !important; border-right: 1px solid #eef2f7 !important; border-bottom: 1px solid #eef2f7 !important; }
  .cr-clean thead tr:first-child th { background: #12275e !important; color: #fff; font-size: 11px; letter-spacing: .04em; }
  .cr-clean thead tr:first-child th button { color: #7dd3fc; }
  .cr-clean thead tr:nth-child(2) th { background: #f1f5f9 !important; color: #334155; font-size: 11px; }
  .cr-clean .cr-hps th { background: #fffbeb !important; color: #92400e; font-size: 11px; }
  .cr-clean .cr-names td { background: #f8fafc !important; color: #64748b; font-size: 10px; letter-spacing: .1em; }
  .cr-clean .cr-grp td { background: #eff6ff !important; color: #1e3a8a; font-size: 10px; letter-spacing: .1em; }
  .cr-clean tbody tr:not(.cr-names):not(.cr-grp):nth-child(even) td { background: #fcfdff; }
  .cr-clean tbody tr:not(.cr-names):not(.cr-grp):hover td { background: #f0f9ff; }
  .cr-clean tbody tr.bg-rose-50 td { background: #fff1f2 !important; }
  .cr-clean td input, .cr-clean th input { background: transparent !important; color: #0f172a !important; -webkit-text-fill-color: #0f172a; opacity: 1 !important; border-radius: 6px; }
  .cr-clean td input:hover, .cr-clean th input:hover { background: #f1f5f9 !important; }
  .cr-clean td input:focus, .cr-clean th input:focus { background: #fff !important; box-shadow: 0 0 0 2px #38bdf8; }
  .cr-clean td input.bg-amber-50 { background: #fef3c7 !important; }
  .cr-clean input[data-col="grade"] { color: #12275e !important; -webkit-text-fill-color: #12275e; }
  .cr-clean tr.bg-rose-50 input[data-col="grade"] { color: #be123c !important; -webkit-text-fill-color: #be123c; }
  .cr-clean tfoot th, .cr-clean tfoot td { background: #fffbeb !important; color: #92400e; }
  .cr-clean .cr-box { border-color: #e2e8f0 !important; border-radius: 8px; background: #f8fafc; }
}`;
const TERM_WORD = ["", "FIRST", "SECOND", "THIRD"];
/** Header boxes the teacher can type in (saved for the whole school). */
const INFO_FIELD: Record<string, "region" | "division" | "depedId"> = {
  REGION: "region",
  DIVISION: "division",
  "SCHOOL ID": "depedId",
};
/** Short header for a column (ST1, ST2, TE, or its own title). */
const shortTitle = (title: string) =>
  /^summative test 1$/i.test(title)
    ? "ST1"
    : /^summative test 2$/i.test(title)
      ? "ST2"
      : /^(term |termly )?exam$/i.test(title)
        ? "TE"
        : title;
const ADD: Record<Comp, { button: string; name: string }> = {
  WW: { button: "+ Quiz / Written Work", name: "Quiz" },
  PT: { button: "+ Performance Task", name: "PT" },
  QA: { button: "+ Exam", name: "Exam" },
};

/** Mean Percentage Score of one column: class average ÷ perfect score × 100. */
const mps = (
  rows: { cells: Partial<Record<string, number | null>> }[],
  col: { id: string; possible: number; placeholder?: boolean },
) => {
  const got = rows
    .map((l) => l.cells[col.id])
    .filter((v): v is number => typeof v === "number");
  if (col.placeholder || !(col.possible > 0) || got.length === 0) return null;
  const mean = got.reduce((a, b) => a + b, 0) / got.length;
  return Math.round((mean / col.possible) * 10000) / 100;
};

/** A score save waiting for the internet (kept on this device). */
type Pending =
  | { t: "manual"; itemId: string; studentId: string; score: number | null }
  | {
      t: "cell";
      sectionId: string;
      studentId: string;
      columnId: string;
      score: number | null;
    };
const QUEUE = "momo-class-record-unsent";
const keyOf = (p: Pending) =>
  p.t === "manual"
    ? `m|${p.itemId}|${p.studentId}`
    : `c|${p.sectionId}|${p.columnId}|${p.studentId}`;
function readQueue(): Pending[] {
  try {
    return JSON.parse(localStorage.getItem(QUEUE) ?? "[]") as Pending[];
  } catch {
    return [];
  }
}
function writeQueue(q: Pending[]) {
  try {
    if (q.length) localStorage.setItem(QUEUE, JSON.stringify(q));
    else localStorage.removeItem(QUEUE);
  } catch {
    // Storage blocked: nothing more we can keep.
  }
}
/** No answer came back from the server (no internet), not a "no". */
const isNetwork = (e: unknown) =>
  (typeof navigator !== "undefined" && !navigator.onLine) ||
  !(e && typeof e === "object" && "data" in e && e.data);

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
export function RecordSheet({
  sectionId,
  r,
  locked = false,
}: {
  sectionId: string;
  r: Data;
  /** Closed for typing: scores can be seen, not changed. */
  locked?: boolean;
}) {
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
  // "always": fail right away with no internet (the score then waits on
  // this device) instead of hanging; weak Wi-Fi gets a few retries.
  const opts = {
    networkMode: "always",
    retry: retryNetwork,
    retryDelay,
  } as const;
  const save = api.grading.setManualScore.useMutation(opts);
  const typeOver = api.grading.setCellScore.useMutation(opts);
  const [unsent, setUnsent] = useState(0);

  const send = useCallback(
    (p: Pending) =>
      p.t === "manual"
        ? save.mutateAsync({
            itemId: p.itemId,
            studentId: p.studentId,
            score: p.score,
          })
        : typeOver.mutateAsync({
            sectionId: p.sectionId,
            studentId: p.studentId,
            columnId: p.columnId,
            score: p.score,
          }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  /** Saves one score; with no internet it waits on this device and goes later. */
  const saveScore = async (p: Pending) => {
    setBusy((n) => n + 1);
    try {
      if (!navigator.onLine) throw new Error("offline");
      await send(p);
      router.refresh();
    } catch (e) {
      if (isNetwork(e)) {
        const q = readQueue().filter((x) => keyOf(x) !== keyOf(p));
        q.push(p);
        writeQueue(q);
        setUnsent(q.length);
      } else
        setError(e instanceof Error ? e.message : "Couldn't save that score.");
    } finally {
      setBusy((n) => n - 1);
    }
  };

  // Send the scores kept on this device as soon as the internet is back
  // (and whenever the class record opens).
  useEffect(() => {
    let running = false;
    const flush = async () => {
      if (running || !navigator.onLine) return;
      const q = readQueue();
      setUnsent(q.length);
      if (!q.length) return;
      running = true;
      const left: Pending[] = [];
      for (const p of q) {
        try {
          await send(p);
        } catch (e) {
          if (isNetwork(e)) left.push(p);
        }
      }
      // Keep anything typed while this was sending.
      const now = readQueue().filter(
        (x) => !q.some((y) => keyOf(y) === keyOf(x) && y.score === x.score),
      );
      const merged = [
        ...left.filter((x) => !now.some((y) => keyOf(y) === keyOf(x))),
        ...now,
      ];
      writeQueue(merged);
      setUnsent(merged.length);
      running = false;
      if (left.length < q.length) router.refresh();
    };
    const onOnline = () => void flush();
    void flush();
    window.addEventListener("online", onOnline);
    const timer = window.setInterval(() => void flush(), 30000);
    return () => {
      window.removeEventListener("online", onOnline);
      window.clearInterval(timer);
    };
  }, [send, router]);
  const ensure = api.grading.addManualItem.useMutation();
  const add = api.grading.addManualItem.useMutation({
    onSettled: done,
    onSuccess: () => {
      setAdding(null);
      setMax("");
    },
    onError: (e) => setError(e.message),
  });
  const setSex = api.grading.setLearnerSex.useMutation({
    onSettled: done,
    onError: (e) => setError(e.message),
  });
  const setStatus = api.grading.setLearnerStatus.useMutation({
    onSettled: done,
    onError: (e) => setError(e.message),
  });
  const [removing, setRemoving] = useState<string | null>(null);
  const changeStatus = (
    studentId: string,
    status: "ACTIVE" | "DROPPED" | "WITHDRAWN",
  ) => {
    setRemoving(null);
    setBusy((b) => b + 1);
    setStatus.mutate({ sectionId, studentId, status });
  };
  const setMaxPts = api.grading.setManualMax.useMutation({
    onSettled: done,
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
  const tail = (c: Comp) => (c === "QA" ? 2 : 3);
  const width =
    2 + COMPS.reduce((s, c) => s + r.columns[c].length + tail(c), 0) + 3;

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
    col: {
      id: string;
      title: string;
      possible: number;
      manual?: boolean;
      placeholder?: boolean;
    },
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
    if (col.placeholder) {
      // A Summative Test or Term Exam column is made on its first score.
      if (score === null) return;
      setBusy((x) => x + 1);
      ensure
        .mutateAsync({
          sectionId,
          title: col.title,
          component: "QA",
          term: r.term,
          part: r.part,
          maxPoints: col.possible,
        })
        .then((it) =>
          saveScore({ t: "manual", itemId: it.id, studentId, score }),
        )
        .catch((e: unknown) =>
          setError(
            e instanceof Error
              ? e.message
              : "Couldn't save. Check the internet.",
          ),
        )
        .finally(() => setBusy((x) => x - 1));
    } else if (col.manual)
      void saveScore({ t: "manual", itemId: col.id, studentId, score });
    // Momo's columns: a typed score replaces Momo's; clearing brings it back.
    else
      void saveScore({
        t: "cell",
        sectionId,
        studentId,
        columnId: col.id,
        score,
      });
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
      <fieldset
        disabled={locked}
        className="mb-3 min-w-0 space-y-2 print:hidden"
      >
        {unsent > 0 && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-900">
            📶 No internet: {unsent} score{unsent === 1 ? "" : "s"} saved on
            this device. They will send when the internet is back.
          </p>
        )}
        {failing.length > 0 && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-900">
            <b>🔴 Failing ({failing.length}):</b>{" "}
            {failing.map((l) => `${l.name} (${show(l.grade)})`).join(", ")}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 text-sm">
          {!adding ? (
            <button
              type="button"
              onClick={() => startAdd("WW")}
              className="bg-navy rounded-lg px-4 py-2 font-bold text-white"
            >
              + Add a column
            </button>
          ) : (
            <form
              className="border-line flex flex-wrap items-end gap-2 rounded-xl border p-3"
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
                  part: r.part,
                  maxPoints: m,
                });
              }}
            >
              <label className="text-xs font-semibold">
                What is it?
                <select
                  value={adding}
                  onChange={(e) => startAdd(e.target.value as Comp)}
                  className="border-line mt-1 block rounded-lg border px-2 py-1.5 text-sm"
                >
                  {COMPS.map((c) => (
                    <option key={c} value={c}>
                      {ADD[c].button.replace("+ ", "")}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold">
                Name
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="border-line mt-1 block w-40 rounded-lg border px-2 py-1.5 text-sm"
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
                  className="border-line mt-1 block w-24 rounded-lg border px-2 py-1.5 text-sm"
                />
              </label>
              <button
                type="submit"
                disabled={add.isPending}
                className="bg-navy rounded-lg px-4 py-2 font-bold text-white disabled:opacity-60"
              >
                Add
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
          {busy > 0 && <span className="text-muted text-xs">Saving…</span>}
          {error && (
            <span className="font-semibold text-rose-700">{error}</span>
          )}
        </div>
      </fieldset>

      <style dangerouslySetInnerHTML={{ __html: SCREEN_CSS }} />
      <div className="cr-clean">
        <div className="mb-2 min-w-[900px] text-[11px]">
          <p className="text-center text-xl font-black tracking-wide">
            CLASS RECORD - TERM {r.term}
          </p>
          <p className="mb-2 text-center text-[9px] italic">
            (Pursuant to DepEd Order No. 015, s. 2026)
          </p>
          <div className="grid grid-cols-[auto_1fr_auto_1fr_auto_1fr] items-center gap-x-2 gap-y-1">
            {[
              ["REGION", r.school.region],
              ["DIVISION", r.school.division],
              ["SCHOOL ID", r.school.depedId],
              ["SCHOOL NAME", r.school.name],
              ["SCHOOL YEAR", r.schoolYear],
              ["GRADE LEVEL", r.gradeLevel],
              ["SECTION", r.section],
              ["TEACHER", r.teacher],
              ["SUBJECT", r.course],
            ].map(([label, value]) => (
              <div key={label} className="contents">
                <span className="text-right font-bold">{label}</span>
                <span className="cr-box border border-slate-500 px-2 py-0.5 text-center">
                  {String(label) in INFO_FIELD ? (
                    <SchoolInfoBox
                      field={INFO_FIELD[String(label)]!}
                      label={String(label)}
                      value={
                        value === null || value === undefined
                          ? ""
                          : String(value)
                      }
                      className="text-inherit"
                    />
                  ) : (
                    (value ?? "")
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
        <fieldset disabled={locked} className="min-w-0">
          <table className="border-collapse">
            <thead>
              <tr className="bg-slate-100">
                <th
                  className={`${cell} min-w-[180px] text-lg font-black`}
                  colSpan={2}
                  rowSpan={2}
                >
                  {`${TERM_WORD[r.term] ?? ""} TERM`}
                </th>
                {COMPS.map((c) => (
                  <th
                    key={c}
                    className={cell}
                    colSpan={r.columns[c].length + tail(c)}
                  >
                    {NAMES[c]} ({r.weights[c]}%)
                    <button
                      type="button"
                      title={ADD[c].button}
                      aria-label={ADD[c].button}
                      onClick={() => startAdd(c)}
                      className="ml-1.5 rounded px-1 font-black hover:bg-white/10 print:hidden"
                    >
                      +
                    </button>
                  </th>
                ))}
                <th className={cell} rowSpan={3}>
                  Initial Grade
                </th>
                <th className={cell} rowSpan={3}>
                  Term Grade
                </th>
                <th className={cell} rowSpan={3}>
                  Descriptor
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
                      <span className="block truncate">
                        {c === "QA" ? shortTitle(col.title) : col.title}
                      </span>
                      {col.skip && (
                        <span className="block text-[9px] font-bold text-slate-500">
                          not counted
                        </span>
                      )}
                      {col.manual && !col.placeholder && (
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
                  ...(c === "QA"
                    ? []
                    : [
                        <th key={`${c}-t`} className={cell}>
                          Total
                        </th>,
                      ]),
                  <th key={`${c}-ps`} className={cell}>
                    PS
                  </th>,
                  <th key={`${c}-ws`} className={cell}>
                    WS
                  </th>,
                ])}
              </tr>
              <tr className="cr-hps bg-amber-50 print:bg-transparent">
                <th
                  className={`${cell} text-right text-[11px] font-bold italic`}
                  colSpan={2}
                >
                  HIGHEST POSSIBLE SCORE
                </th>
                {COMPS.map((c) => [
                  ...r.columns[c].map((col) => (
                    <th
                      key={col.id}
                      className={col.manual ? `${cell} p-0` : cell}
                    >
                      {col.manual ? (
                        <input
                          key={`${col.id}-${col.possible}`}
                          defaultValue={show(col.possible)}
                          inputMode="decimal"
                          aria-label={`Perfect score of ${col.title}`}
                          title="Perfect score: type it here"
                          onFocus={(e) => e.currentTarget.select()}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") e.currentTarget.blur();
                          }}
                          onBlur={(e) => {
                            const text = e.currentTarget.value.trim();
                            if (
                              text === "" ||
                              (Number(text) === col.possible &&
                                !col.placeholder)
                            )
                              return;
                            const m = Number(text);
                            if (!(m > 0) || m > 1000) {
                              setError("Type a perfect score above 0.");
                              return;
                            }
                            setError(null);
                            setBusy((x) => x + 1);
                            if (col.placeholder)
                              add.mutate({
                                sectionId,
                                title: col.title,
                                component: c,
                                term: r.term,
                                part: r.part,
                                maxPoints: m,
                              });
                            else
                              setMaxPts.mutate({
                                itemId: col.id,
                                maxPoints: m,
                              });
                          }}
                          className={`w-12 py-1 text-center font-bold outline-none focus:bg-amber-100 focus:ring-2 focus:ring-amber-400 print:bg-transparent ${"bg-white"}`}
                        />
                      ) : (
                        show(col.possible)
                      )}
                    </th>
                  )),
                  ...(c === "QA"
                    ? []
                    : [
                        <th key={`${c}-t`} className={cell}>
                          {show(highest(c))}
                        </th>,
                      ]),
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
              <tr className="cr-names bg-[#0b2a5b] font-bold text-white">
                <td className={`${cell} text-left`} colSpan={width}>
                  LEARNERS&apos; NAMES
                </td>
              </tr>
              {groups.map((g) => [
                <tr key={g.label} className="cr-grp bg-slate-200 font-bold">
                  <td className={cell} />
                  <td className={`${cell} text-left`} colSpan={width - 1}>
                    {g.label}
                    {g.label === "SEX NOT SET" && (
                      <span className="ml-2 font-semibold text-slate-600 print:hidden">
                        — tap M (male) or F (female) beside each name to sort
                        them
                      </span>
                    )}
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
                        {l.sex !== "M" && l.sex !== "F" && (
                          <span className="ml-2 inline-flex gap-1 print:hidden">
                            {(["M", "F"] as const).map((x) => (
                              <button
                                key={x}
                                type="button"
                                disabled={setSex.isPending}
                                title={x === "M" ? "Male" : "Female"}
                                onClick={() => {
                                  setBusy((b) => b + 1);
                                  setSex.mutate({
                                    sectionId,
                                    studentId: l.id,
                                    sex: x,
                                  });
                                }}
                                className={`rounded px-1.5 text-[10px] font-extrabold text-white ${x === "M" ? "bg-sky-600 hover:bg-sky-700" : "bg-pink-600 hover:bg-pink-700"}`}
                              >
                                {x}
                              </button>
                            ))}
                          </span>
                        )}
                        {removing === l.id ? (
                          <span className="ml-2 inline-flex gap-1 print:hidden">
                            <button
                              type="button"
                              onClick={() => changeStatus(l.id, "WITHDRAWN")}
                              className="rounded bg-amber-600 px-1.5 text-[10px] font-extrabold text-white hover:bg-amber-700"
                            >
                              Transferred
                            </button>
                            <button
                              type="button"
                              onClick={() => changeStatus(l.id, "DROPPED")}
                              className="rounded bg-rose-600 px-1.5 text-[10px] font-extrabold text-white hover:bg-rose-700"
                            >
                              Dropped
                            </button>
                            <button
                              type="button"
                              onClick={() => setRemoving(null)}
                              className="rounded bg-slate-200 px-1.5 text-[10px] font-extrabold text-slate-700 hover:bg-slate-300"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            title="Remove from this class (transferred or dropped)"
                            aria-label={`Remove ${l.name}`}
                            disabled={setStatus.isPending}
                            onClick={() => setRemoving(l.id)}
                            className="ml-2 rounded px-1 text-xs font-bold text-slate-400 hover:bg-rose-100 hover:text-rose-700 print:hidden"
                          >
                            ✕
                          </button>
                        )}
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
                                className={`w-12 px-0.5 py-1 text-center text-[13px] outline-none focus:bg-amber-100 focus:ring-2 focus:ring-amber-400 print:w-auto print:bg-transparent ${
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
                        ...(c === "QA"
                          ? []
                          : [
                              <td
                                key={`${c}-t`}
                                className={`${cell} font-semibold`}
                              >
                                {l.totals[c].possible
                                  ? show(l.totals[c].score)
                                  : ""}
                              </td>,
                            ]),
                        <td key={`${c}-ps`} className={cell}>
                          {show(l.totals[c].ps)}
                        </td>,
                        <td key={`${c}-ws`} className={`${cell} font-semibold`}>
                          {show(l.totals[c].ws)}
                        </td>,
                      ])}
                      <td className={`${cell} font-semibold`}>
                        {show(l.initial)}
                      </td>
                      <td
                        className={`${cell} p-0`}
                        title={
                          l.gradeTyped
                            ? `You typed this grade. From the scores it would be ${show(l.gradeComputed) || "blank"}. Clear it to use that.`
                            : "Type a grade here to set it yourself."
                        }
                      >
                        <input
                          key={`grade-${show(l.grade)}-${l.gradeTyped}`}
                          data-row={row}
                          data-col="grade"
                          defaultValue={show(l.grade)}
                          inputMode="numeric"
                          aria-label={`Term grade, ${l.name}`}
                          onFocus={(e) => e.currentTarget.select()}
                          onKeyDown={(e) => move(e, row, "grade")}
                          onBlur={(e) => {
                            const text = e.currentTarget.value.trim();
                            const g = text === "" ? null : Number(text);
                            if (
                              g !== null &&
                              (!Number.isInteger(g) || g < 60 || g > 100)
                            ) {
                              e.currentTarget.classList.add("bg-rose-100");
                              setError("A grade goes from 60 to 100.");
                              return;
                            }
                            e.currentTarget.classList.remove("bg-rose-100");
                            if (g === null ? !l.gradeTyped : g === l.grade)
                              return;
                            setError(null);
                            void saveScore({
                              t: "cell",
                              sectionId,
                              studentId: l.id,
                              columnId: r.gradeKey,
                              score: g,
                            });
                          }}
                          className={`w-12 py-1 text-center text-[14px] font-black outline-none focus:bg-amber-100 focus:ring-2 focus:ring-amber-400 print:bg-transparent ${
                            l.gradeTyped ? "bg-amber-50" : "bg-transparent"
                          } ${fail ? "text-rose-700" : ""}`}
                        />
                      </td>
                      <td
                        className={`${cell} font-bold whitespace-nowrap ${fail ? "text-rose-700" : "text-slate-800"}`}
                      >
                        {l.grade === null ? (
                          ""
                        ) : (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] print:bg-transparent print:p-0 ${BADGE[descriptor(l.grade)] ?? ""}`}
                          >
                            {descriptor(l.grade)}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                }),
              ])}
            </tbody>
            <tfoot>
              <tr className="cr-hps bg-amber-50 font-bold print:bg-transparent">
                <th
                  className={`${cell} text-right text-[11px] font-bold italic`}
                  colSpan={2}
                  title="Mean Percentage Score: the class average on the exam, out of 100"
                >
                  MEAN PERCENTAGE SCORE (MPS)
                </th>
                {COMPS.map((c) => [
                  ...r.columns[c].map((col) => (
                    <td key={col.id} className={cell}>
                      {c === "QA" ? show(mps(order, col)) : ""}
                    </td>
                  )),
                  ...Array.from({ length: tail(c) }, (_, i) => (
                    <td key={`${c}-f${i}`} className={cell} />
                  )),
                ])}
                <td className={cell} colSpan={3} />
              </tr>
            </tfoot>
          </table>
        </fieldset>
      </div>
      {!locked && r.removed.length > 0 && (
        <div className="mt-3 text-sm print:hidden">
          <p className="font-bold text-slate-700">
            Removed from this class ({r.removed.length})
          </p>
          <ul className="mt-1 space-y-1">
            {r.removed.map((x) => (
              <li key={x.id} className="flex items-center gap-2">
                <span>
                  {x.name} — <span className="text-slate-500">{x.status}</span>
                </span>
                <button
                  type="button"
                  disabled={setStatus.isPending}
                  onClick={() => changeStatus(x.id, "ACTIVE")}
                  className="rounded border border-slate-300 px-2 text-xs font-semibold hover:bg-slate-100"
                >
                  Bring back
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
