"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { api } from "~/trpc/react";

type Kind = "WW" | "PT" | "QA";

/** The three DepEd components, as teachers say them. */
const KINDS: Array<{ id: Kind; button: string; name: string; label: string }> =
  [
    {
      id: "WW",
      button: "+ Quiz",
      name: "Quiz",
      label: "📝 Quiz / written work",
    },
    {
      id: "PT",
      button: "+ Project",
      name: "Project",
      label: "🛠️ Project / performance task",
    },
    { id: "QA", button: "+ Exam", name: "Exam", label: "📄 Exam" },
  ];
const LABEL = Object.fromEntries(KINDS.map((k) => [k.id, k.label])) as Record<
  string,
  string
>;

type Student = { id: string; name: string | null; studentNumber: string };

/**
 * Grades the teacher types in by hand (a paper quiz, a project, an exam),
 * like a paper class record. They count in the DepEd grade together with
 * Momo's automatic scores.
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
  const list = useMemo(() => items.data ?? [], [items.data]);

  const [openId, setOpenId] = useState<string | null>(null);
  const [newKind, setNewKind] = useState<Kind | null>(null);
  const [title, setTitle] = useState("");
  const [max, setMax] = useState("");
  const [term, setTerm] = useState(1);
  const [error, setError] = useState<string | null>(null);

  // Show the newest activity when the page opens.
  useEffect(() => {
    if (!openId && list.length) setOpenId(list[list.length - 1]!.id);
  }, [list, openId]);

  const refresh = () => {
    void utils.grading.manualItems.invalidate({ sectionId });
    router.refresh();
  };
  const add = api.grading.addManualItem.useMutation({
    onSuccess: (created) => {
      setNewKind(null);
      setMax("");
      setOpenId(created.id);
      refresh();
    },
  });
  const remove = api.grading.deleteManualItem.useMutation({
    onSuccess: () => {
      setOpenId(null);
      refresh();
    },
  });
  const save = api.grading.setManualScore.useMutation({ onSuccess: refresh });

  const start = (k: (typeof KINDS)[number]) => {
    const n = list.filter((i) => i.component === k.id).length + 1;
    setNewKind(k.id);
    setTitle(`${k.name} ${n}`);
    setMax("");
  };
  const maxN = Number(max);
  const open = list.find((i) => i.id === openId) ?? null;
  const filled = open
    ? students.filter((s) => open.scores[s.id] !== undefined).length
    : 0;

  return (
    <section className="border-line bg-surface shadow-card overflow-hidden rounded-2xl border">
      <div className="px-5 py-4">
        <h2 className="text-ink text-lg font-extrabold">
          ✍️ Type grades by hand
        </h2>
        <p className="text-muted mt-1 text-sm">
          For work done on paper. Pick what it is, type the perfect score, then
          type each learner&apos;s score.
        </p>

        {/* Step 1: what is it? */}
        <div className="mt-4 flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => start(k)}
              className={`rounded-xl border-2 px-5 py-3 text-base font-extrabold transition ${
                newKind === k.id
                  ? "border-brand bg-brand text-white"
                  : "border-brand/40 bg-brand-soft text-brand hover:border-brand"
              }`}
            >
              {k.button}
            </button>
          ))}
        </div>

        {/* Step 2: name and perfect score */}
        {newKind && (
          <form
            className="bg-canvas mt-4 flex flex-wrap items-end gap-4 rounded-xl p-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (title.trim() && maxN > 0) {
                add.mutate({
                  sectionId,
                  title,
                  component: newKind,
                  term,
                  maxPoints: maxN,
                });
              }
            }}
          >
            <label className="text-ink text-sm font-bold">
              Name
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={80}
                className="border-line bg-surface text-ink mt-1 block w-44 rounded-lg border px-3 py-2 text-base font-normal"
              />
            </label>
            <label className="text-ink text-sm font-bold">
              Perfect score
              <input
                value={max}
                onChange={(e) => setMax(e.target.value)}
                inputMode="decimal"
                placeholder="e.g. 20"
                autoFocus
                className="border-line bg-surface text-ink mt-1 block w-28 rounded-lg border px-3 py-2 text-base font-normal"
              />
            </label>
            {!singleTerm && (
              <label className="text-ink text-sm font-bold">
                Term
                <select
                  value={term}
                  onChange={(e) => setTerm(Number(e.target.value))}
                  className="border-line bg-surface text-ink mt-1 block rounded-lg border px-3 py-2 text-base font-normal"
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
              disabled={!title.trim() || !(maxN > 0) || add.isPending}
              className="bg-navy rounded-xl px-5 py-2.5 text-base font-bold text-white disabled:opacity-40"
            >
              {add.isPending ? "…" : "Next: type scores →"}
            </button>
            <button
              type="button"
              onClick={() => setNewKind(null)}
              className="text-muted text-sm font-semibold hover:underline"
            >
              Cancel
            </button>
            {add.error && (
              <p className="w-full text-sm text-rose-600">
                {add.error.message}
              </p>
            )}
          </form>
        )}
      </div>

      {students.length === 0 && <FillClass sectionId={sectionId} />}

      {/* Your activities */}
      {list.length > 0 && (
        <div className="border-line border-t px-5 py-3">
          <p className="text-muted text-xs font-bold">
            Your grades (tap one to open):
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {list.map((i) => (
              <button
                key={i.id}
                type="button"
                onClick={() => setOpenId(i.id)}
                className={`rounded-full px-3 py-1.5 text-sm font-bold transition ${
                  i.id === openId
                    ? "bg-navy text-white"
                    : "bg-canvas text-ink hover:bg-brand-soft"
                }`}
              >
                {i.title} · /{i.maxPoints}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step 3: the scores, one learner per line */}
      {open && (
        <div className="border-line border-t">
          <div className="bg-canvas flex flex-wrap items-center justify-between gap-2 px-5 py-3">
            <div>
              <p className="text-ink font-extrabold">
                {open.title}{" "}
                <span className="text-muted font-semibold">
                  · perfect score {open.maxPoints}
                </span>
              </p>
              <p className="text-muted text-xs">
                {LABEL[open.component]}
                {singleTerm ? "" : ` · Term ${open.term}`} · {filled} of{" "}
                {students.length} scores typed
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (confirm(`Delete "${open.title}" and all its scores?`))
                  remove.mutate({ itemId: open.id });
              }}
              className="text-sm font-bold text-rose-600 hover:underline"
            >
              Delete this
            </button>
          </div>
          {error && (
            <p className="bg-rose-50 px-5 py-2 text-sm font-semibold text-rose-700">
              {error}
            </p>
          )}
          <ul className="divide-line divide-y">
            {students.map((st, n) => (
              <li
                key={`${open.id}-${st.id}`}
                className="flex items-center justify-between gap-3 px-5 py-2"
              >
                <span className="text-ink min-w-0 truncate text-sm font-semibold">
                  <span className="text-muted mr-2 text-xs">{n + 1}.</span>
                  {st.name ?? st.studentNumber}
                </span>
                <ScoreBox
                  value={open.scores[st.id]}
                  max={open.maxPoints}
                  onSave={(score) => {
                    setError(null);
                    save.mutate(
                      { itemId: open.id, studentId: st.id, score },
                      {
                        onError: (e) =>
                          setError(`${st.name ?? "Learner"}: ${e.message}`),
                      },
                    );
                  }}
                />
              </li>
            ))}
          </ul>
          <p className="text-muted border-line border-t px-5 py-2.5 text-xs">
            Scores save by themselves. Leave it empty if not checked yet. Type{" "}
            <b>0</b> if the learner didn&apos;t submit.
          </p>
        </div>
      )}
    </section>
  );
}

/** One learner's score, with the perfect score beside it; saves on leaving. */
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
    <span className="inline-flex shrink-0 items-center gap-1.5">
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
        aria-label="Score"
        className={`w-16 rounded-lg border px-2 py-1.5 text-center text-base font-bold ${
          bad
            ? "border-rose-400 bg-rose-50 text-rose-700"
            : "border-line bg-surface text-ink"
        }`}
      />
      <span className="text-muted text-sm">/ {max}</span>
      {bad && (
        <span className="text-xs font-semibold text-rose-600">
          0–{max} only
        </span>
      )}
    </span>
  );
}

/** An empty class: enroll all learners of a section in one tap. */
export function FillClass({ sectionId }: { sectionId: string }) {
  const router = useRouter();
  const rooms = api.grading.homeroomsForClass.useQuery({ sectionId });
  const [pick, setPick] = useState<string>("");
  const chosen = pick !== "" ? pick : (rooms.data?.suggested ?? "");
  const enroll = api.grading.enrollHomeroom.useMutation({
    onSuccess: () => router.refresh(),
  });
  return (
    <div className="mx-5 mb-4 rounded-xl border-2 border-amber-300 bg-amber-50 p-4">
      <p className="font-extrabold text-amber-900">
        This class has no learners yet.
      </p>
      <p className="mt-1 text-sm text-amber-900">
        Add the learners of their section, then their names appear here so you
        can type their scores.
      </p>
      {rooms.data?.rooms.length === 0 ? (
        <p className="mt-2 text-sm text-amber-900">
          No sections yet. Ask the school admin to add them in Admin → People.
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select
            value={chosen}
            onChange={(e) => setPick(e.target.value)}
            className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
          >
            <option value="">Choose the section…</option>
            {rooms.data?.rooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label} ({r.learners})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!chosen || enroll.isPending}
            onClick={() => enroll.mutate({ sectionId, homeroomId: chosen })}
            className="bg-navy rounded-lg px-4 py-2 text-sm font-bold text-white disabled:opacity-40"
          >
            {enroll.isPending ? "Adding…" : "Add all learners"}
          </button>
          {enroll.error && (
            <span className="text-sm text-rose-700">
              {enroll.error.message}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
