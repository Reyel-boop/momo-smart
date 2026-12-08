"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "~/trpc/react";

type Kind = "WW" | "PT" | "QA";

/** The three DepEd components, in plain words. */
const KINDS: Array<{ id: Kind; icon: string; label: string; hint: string }> = [
  { id: "WW", icon: "📝", label: "Written work", hint: "quiz, seatwork, short test" },
  { id: "PT", icon: "🛠️", label: "Performance task", hint: "project, demo, recitation" },
  { id: "QA", icon: "📄", label: "Exam", hint: "periodical or long exam" },
];
const KIND_LABEL: Record<string, string> = {
  WW: "📝 Written work",
  PT: "🛠️ Performance task",
  QA: "📄 Exam",
};

/** One-tap names that also pick the kind of work. */
const QUICK: Array<{ name: string; kind: Kind }> = [
  { name: "Quiz", kind: "WW" },
  { name: "Seatwork", kind: "WW" },
  { name: "Project", kind: "PT" },
  { name: "Recitation", kind: "PT" },
  { name: "Long test", kind: "QA" },
];

type Student = { id: string; name: string | null; studentNumber: string };

/**
 * "Add your own scores": score columns the teacher keeps by hand (a paper
 * quiz, a project…). They count in the DepEd grade with Momo's automatic
 * work. Empty = not checked yet; 0 = not submitted.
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
  const [kind, setKind] = useState<Kind>("WW");
  const [term, setTerm] = useState(1);
  const [max, setMax] = useState("");
  const [error, setError] = useState<string | null>(null);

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

  const list = items.data ?? [];
  const maxN = Number(max);
  const canAdd = title.trim().length > 0 && maxN > 0 && !add.isPending;

  return (
    <section className="border-line bg-surface shadow-card overflow-hidden rounded-2xl border">
      {/* Title and the 3 steps */}
      <div className="border-line border-b px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-ink text-lg font-extrabold">✍️ Add your own scores</h2>
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="bg-navy hover:bg-navy-deep rounded-xl px-4 py-2.5 text-sm font-bold text-white transition"
          >
            {adding ? "Cancel" : "+ New score column"}
          </button>
        </div>
        <ol className="text-muted mt-2 grid gap-1 text-sm sm:grid-cols-3">
          <li>
            <b className="text-ink">1.</b> Tap <b>+ New score column</b> for a quiz, project or exam done on paper.
          </li>
          <li>
            <b className="text-ink">2.</b> Type each learner&apos;s score in the table.
          </li>
          <li>
            <b className="text-ink">3.</b> Done. The grade updates by itself.
          </li>
        </ol>
      </div>

      {/* New column */}
      {adding && (
        <form
          className="bg-canvas border-line space-y-4 border-b px-5 py-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (canAdd) {
              add.mutate({ sectionId, title, component: kind, term: singleTerm ? 1 : term, maxPoints: maxN });
            }
          }}
        >
          <div>
            <p className="text-ink text-sm font-bold">What is it?</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <button
                  key={q.name}
                  type="button"
                  onClick={() => {
                    const n = list.filter((i) => i.title.startsWith(q.name)).length + 1;
                    setTitle(`${q.name} ${n}`);
                    setKind(q.kind);
                  }}
                  className="border-line bg-surface text-ink hover:border-brand rounded-full border px-3 py-1 text-sm font-semibold"
                >
                  {q.name}
                </button>
              ))}
            </div>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="or type a name, e.g. Quiz 3"
              maxLength={80}
              className="border-line bg-surface text-ink mt-2 w-full max-w-sm rounded-lg border px-3 py-2 text-sm"
            />
          </div>

          <div>
            <p className="text-ink text-sm font-bold">What kind of work?</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {KINDS.map((k) => (
                <button
                  key={k.id}
                  type="button"
                  onClick={() => setKind(k.id)}
                  className={`rounded-xl border-2 px-3 py-2.5 text-left transition ${
                    kind === k.id ? "border-brand bg-brand-soft" : "border-line bg-surface hover:border-brand/50"
                  }`}
                >
                  <span className="text-ink block text-sm font-bold">
                    {k.icon} {k.label}
                  </span>
                  <span className="text-muted block text-xs">{k.hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4">
            <label className="text-ink text-sm font-bold">
              Perfect score
              <input
                value={max}
                onChange={(e) => setMax(e.target.value)}
                inputMode="decimal"
                placeholder="e.g. 20"
                className="border-line bg-surface text-ink mt-1 block w-28 rounded-lg border px-3 py-2 text-sm font-normal"
              />
            </label>
            {!singleTerm && (
              <label className="text-ink text-sm font-bold">
                Term
                <select
                  value={term}
                  onChange={(e) => setTerm(Number(e.target.value))}
                  className="border-line bg-surface text-ink mt-1 block rounded-lg border px-3 py-2 text-sm font-normal"
                >
                  {[1, 2, 3].map((t) => (
                    <option key={t} value={t}>
                      Term {t}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              type="submit"
              disabled={!canAdd}
              className="bg-brand rounded-xl px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40"
            >
              {add.isPending ? "Adding…" : "Add column"}
            </button>
          </div>
          {add.error && <p className="text-xs text-rose-600">{add.error.message}</p>}
        </form>
      )}

      {error && <p className="bg-rose-50 px-5 py-2 text-sm font-semibold text-rose-700">{error}</p>}

      {/* The scores */}
      {list.length === 0 ? (
        <p className="text-muted px-5 py-5 text-sm">
          No scores yet. Tap <b>+ New score column</b> to add your first quiz or project.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="bg-canvas">
                <th className="bg-canvas text-muted sticky left-0 z-10 px-5 py-2 text-xs font-bold">Learner</th>
                {list.map((item) => (
                  <th key={item.id} className="min-w-[130px] px-2 py-2 text-center align-bottom">
                    <span className="text-ink block text-sm font-extrabold">{item.title}</span>
                    <span className="text-muted block text-[11px] font-semibold">
                      {KIND_LABEL[item.component]}
                      {singleTerm ? "" : ` · Term ${item.term}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Delete "${item.title}" and all its scores?`)) remove.mutate({ itemId: item.id });
                      }}
                      className="mt-0.5 text-[11px] font-bold text-rose-500 hover:underline"
                    >
                      ✕ Delete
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
          <p className="text-muted border-line border-t px-5 py-2.5 text-xs">
            Empty box = not checked yet (doesn&apos;t count). <b>0</b> = didn&apos;t submit (lowers the grade). Scores
            save by themselves.
          </p>
        </div>
      )}
    </section>
  );
}

/** One score box with its perfect score beside it; saves when you leave it. */
function ScoreBox({
  value,
  max,
  onSave,
}: {
  value: number | undefined;
  max: number;
  onSave: (score: number | null) => void;
}) {
  const saved = value === undefined ? "" : String(value);
  const [text, setText] = useState(saved);
  const [bad, setBad] = useState(false);
  const commit = () => {
    const t = text.trim();
    if (t === saved) return;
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
    <span className="inline-flex items-center gap-1">
      <input
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setBad(false);
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        inputMode="decimal"
        title={`0 to ${max}`}
        className={`w-14 rounded-md border px-2 py-1 text-center text-sm font-semibold ${
          bad ? "border-rose-400 bg-rose-50 text-rose-700" : "border-line bg-canvas text-ink"
        }`}
      />
      <span className="text-muted text-xs">/{max}</span>
    </span>
  );
}
