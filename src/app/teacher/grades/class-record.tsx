"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "~/trpc/react";

const COMPONENTS = [
  { id: "WW", label: "Written Works" },
  { id: "PT", label: "Performance Tasks" },
  { id: "QA", label: "Exams" },
] as const;
const SHORT: Record<string, string> = { WW: "WW", PT: "PT", QA: "Exam" };

type Student = { id: string; name: string | null; studentNumber: string };

/**
 * The class record: score columns the teacher keeps by hand (a paper quiz,
 * a project, a recitation…). Scores count in the DepEd grade together with
 * Momo's automatic work. Blank = not entered yet; type 0 for work not done.
 */
export function ClassRecord({
  sectionId,
  students,
  singleTerm,
}: {
  sectionId: string;
  students: Student[];
  singleTerm: boolean;
}) {
  const router = useRouter();
  const utils = api.useUtils();
  const items = api.grading.manualItems.useQuery({ sectionId });
  const refresh = () => {
    void utils.grading.manualItems.invalidate({ sectionId });
    router.refresh();
  };

  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [component, setComponent] = useState<"WW" | "PT" | "QA">("WW");
  const [term, setTerm] = useState(1);
  const [max, setMax] = useState("");
  const add = api.grading.addManualItem.useMutation({
    onSuccess: () => {
      setAdding(false);
      setTitle("");
      setMax("");
      refresh();
    },
  });
  const remove = api.grading.deleteManualItem.useMutation({ onSuccess: refresh });
  const save = api.grading.setManualScore.useMutation({ onSuccess: refresh });
  const [error, setError] = useState<string | null>(null);

  const list = items.data ?? [];
  const maxN = Number(max);

  return (
    <section className="border-line bg-surface shadow-card overflow-hidden rounded-2xl border">
      <div className="border-line flex flex-wrap items-start justify-between gap-3 border-b px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-ink text-lg font-extrabold">✍️ Class record (scores you enter)</h2>
          <p className="text-muted mt-0.5 text-sm">
            Add a column for work done outside Momo (a paper quiz, a project, a recitation) and type each learner&apos;s score. It counts in the grade together with Momo&apos;s automatic scores. Leave a box blank if not checked yet; type 0 if the work wasn&apos;t done.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="bg-navy hover:bg-navy-deep shrink-0 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition"
        >
          {adding ? "Cancel" : "+ Add a score column"}
        </button>
      </div>

      {adding && (
        <form
          className="bg-canvas border-line flex flex-wrap items-end gap-3 border-b px-5 py-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (title.trim() && maxN > 0) add.mutate({ sectionId, title, component, term: singleTerm ? 1 : term, maxPoints: maxN });
          }}
        >
          <label className="text-muted text-xs font-bold">
            Name
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Quiz 3 (paper)" maxLength={80} className="border-line bg-surface text-ink mt-1 block w-52 rounded-lg border px-3 py-2 text-sm font-normal" />
          </label>
          <label className="text-muted text-xs font-bold">
            Counts as
            <select value={component} onChange={(e) => setComponent(e.target.value as "WW" | "PT" | "QA")} className="border-line bg-surface text-ink mt-1 block rounded-lg border px-3 py-2 text-sm font-normal">
              {COMPONENTS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          {!singleTerm && (
            <label className="text-muted text-xs font-bold">
              Term
              <select value={term} onChange={(e) => setTerm(Number(e.target.value))} className="border-line bg-surface text-ink mt-1 block rounded-lg border px-3 py-2 text-sm font-normal">
                {[1, 2, 3].map((t) => (
                  <option key={t} value={t}>
                    Term {t}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="text-muted text-xs font-bold">
            Highest score
            <input value={max} onChange={(e) => setMax(e.target.value)} inputMode="decimal" placeholder="e.g. 20" className="border-line bg-surface text-ink mt-1 block w-24 rounded-lg border px-3 py-2 text-sm font-normal" />
          </label>
          <button type="submit" disabled={!title.trim() || !(maxN > 0) || add.isPending} className="bg-brand rounded-lg px-4 py-2 text-sm font-bold text-white disabled:opacity-40">
            {add.isPending ? "Adding…" : "Add column"}
          </button>
          {add.error && <p className="w-full text-xs text-rose-600">{add.error.message}</p>}
        </form>
      )}

      {error && <p className="bg-rose-50 px-5 py-2 text-sm font-semibold text-rose-700">{error}</p>}

      {list.length === 0 ? (
        <p className="text-muted px-5 py-5 text-sm">No columns yet. Tap &ldquo;+ Add a score column&rdquo; to start.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="bg-canvas text-muted text-[11px] font-bold tracking-wider uppercase">
                <th className="bg-canvas sticky left-0 z-10 px-5 py-2">Learner</th>
                {list.map((item) => (
                  <th key={item.id} className="min-w-[110px] px-2 py-2 text-center align-bottom">
                    <span className="text-ink block text-xs normal-case">{item.title}</span>
                    <span className="block normal-case">
                      {SHORT[item.component]}
                      {singleTerm ? "" : ` · T${item.term}`} · /{item.maxPoints}
                    </span>
                    <button
                      type="button"
                      onClick={() => confirm(`Delete the column "${item.title}" and all its scores?`) && remove.mutate({ itemId: item.id })}
                      className="text-[10px] font-bold text-rose-500 normal-case hover:underline"
                    >
                      delete
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-line divide-y">
              {students.map((st) => (
                <tr key={st.id}>
                  <td className="bg-surface sticky left-0 z-10 px-5 py-1.5">
                    <span className="text-ink block truncate font-semibold">{st.name ?? st.studentNumber}</span>
                  </td>
                  {list.map((item) => (
                    <td key={item.id} className="px-2 py-1.5 text-center">
                      <ScoreBox
                        value={item.scores[st.id]}
                        max={item.maxPoints}
                        onSave={(score) => {
                          setError(null);
                          save.mutate(
                            { itemId: item.id, studentId: st.id, score },
                            { onError: (e) => setError(`${st.name ?? "Learner"}: ${e.message}`) },
                          );
                        }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** One score: saved when you leave the box (or press Enter). */
function ScoreBox({ value, max, onSave }: { value: number | undefined; max: number; onSave: (score: number | null) => void }) {
  const [text, setText] = useState(value === undefined ? "" : String(value));
  const [bad, setBad] = useState(false);
  const commit = () => {
    const t = text.trim();
    if (t === (value === undefined ? "" : String(value))) return;
    if (t === "") return onSave(null);
    const n = Number(t);
    if (!Number.isFinite(n) || n < 0 || n > max) {
      setBad(true);
      return;
    }
    setBad(false);
    onSave(n);
  };
  return (
    <input
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        setBad(false);
      }}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      inputMode="decimal"
      title={`0 to ${max}`}
      className={`w-16 rounded-md border px-2 py-1 text-center text-sm font-semibold ${bad ? "border-rose-400 bg-rose-50 text-rose-700" : "border-line bg-canvas text-ink"}`}
    />
  );
}
