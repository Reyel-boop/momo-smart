import { type Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "~/app/_components/page-header";
import { api } from "~/trpc/server";

export const metadata: Metadata = { title: "Item analysis · Momo Smart" };
export const dynamic = "force-dynamic";

/** Which questions most learners got wrong, per quiz or Exam. */
export default async function ItemAnalysisPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string; set?: string }>;
}) {
  const { section, set } = await searchParams;
  if (!section) {
    return (
      <p className="text-muted text-sm">
        Open this from{" "}
        <Link href="/teacher/progress" className="text-brand font-semibold">
          Class Record
        </Link>
        .
      </p>
    );
  }
  const sets = await api.grading.itemAnalysisSets({ sectionId: section });
  const chosen = sets.find((s) => s.id === set) ?? sets[sets.length - 1] ?? null;
  const data = chosen ? await api.grading.itemAnalysis({ assessmentId: chosen.id }) : null;
  const hard = data?.questions.filter((q) => q.percent !== null && q.percent < 50).length ?? 0;

  return (
    <div className="page-navy mx-auto max-w-5xl space-y-6">
      <PageHeader
        title="Item analysis"
        subtitle="Which questions most learners got wrong. Re-teach the red ones. Each learner's latest finished try counts."
      />
      <Link href={`/teacher/progress?section=${section}`} className="text-brand text-sm font-semibold hover:underline">
        ← Class Record
      </Link>

      {sets.length === 0 ? (
        <p className="border-line bg-surface text-muted rounded-2xl border p-6 text-sm">
          No quiz or Exam has been answered in this class yet.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {sets.map((s) => (
              <Link
                key={s.id}
                href={`?section=${section}&set=${s.id}`}
                className={`rounded-full px-3 py-1.5 text-sm font-bold transition ${
                  s.id === chosen?.id ? "bg-navy text-white" : "bg-surface border-line text-ink hover:bg-brand-soft border"
                }`}
              >
                {s.title} · {s.takers}
              </Link>
            ))}
          </div>

          {data && (
            <section className="border-line bg-surface shadow-card overflow-hidden rounded-2xl border">
              <div className="border-line border-b px-5 py-4">
                <h2 className="text-ink text-lg font-extrabold">{data.title}</h2>
                <p className="text-muted text-sm">
                  {data.takers} learner{data.takers === 1 ? "" : "s"} finished it.{" "}
                  {hard > 0 ? (
                    <b className="text-rose-700">{hard} question{hard === 1 ? " was" : "s were"} answered right by fewer than half.</b>
                  ) : (
                    "Most learners got every question right."
                  )}{" "}
                  Hardest first.
                </p>
              </div>
              <ol className="divide-line divide-y">
                {data.questions.map((q) => {
                  const tone =
                    q.percent === null ? "bg-canvas text-muted" : q.percent < 50 ? "bg-rose-100 text-rose-800" : q.percent < 75 ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800";
                  const most = Math.max(1, ...q.options.map((o) => o.picks));
                  return (
                    <li key={q.id} className="px-5 py-4">
                      <div className="flex items-start gap-3">
                        <span className={`shrink-0 rounded-lg px-2.5 py-1 text-sm font-black ${tone}`}>
                          {q.percent === null ? "—" : `${q.percent}%`}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-ink text-sm font-semibold whitespace-pre-line">
                            <span className="text-muted mr-1">Q{q.number}.</span>
                            {q.prompt}
                          </p>
                          <p className="text-muted mt-0.5 text-xs">
                            {q.right} of {q.answered} got it right
                          </p>
                          {q.options.length > 0 && (
                            <ul className="mt-2 space-y-1">
                              {q.options.map((o) => (
                                <li key={o.label} className="flex items-center gap-2 text-xs">
                                  <span className={`w-5 shrink-0 font-black ${o.isCorrect ? "text-emerald-700" : "text-muted"}`}>{o.label}</span>
                                  <span className="bg-canvas relative h-5 w-40 shrink-0 overflow-hidden rounded">
                                    <span
                                      className={`absolute inset-y-0 left-0 ${o.isCorrect ? "bg-emerald-400" : "bg-slate-300"}`}
                                      style={{ width: `${(o.picks / most) * 100}%` }}
                                    />
                                  </span>
                                  <span className="text-ink w-6 shrink-0 text-right font-bold">{o.picks}</span>
                                  <span className={`min-w-0 truncate ${o.isCorrect ? "font-bold text-emerald-800" : "text-muted"}`}>
                                    {o.text}
                                    {o.isCorrect ? " ✓" : ""}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </>
      )}
    </div>
  );
}
