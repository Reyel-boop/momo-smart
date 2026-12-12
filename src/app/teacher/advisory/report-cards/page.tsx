import { type Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "~/app/_components/page-header";
import { ReportCardSheet } from "~/app/_components/report-card-sheet";
import { PrintButton } from "~/app/teacher/grades/student/[studentId]/print-button";
import { api } from "~/trpc/server";

export const metadata: Metadata = { title: "Report cards · Momo Smart" };
export const dynamic = "force-dynamic";

/** Only the report cards print, one learner per page. */
const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #cards, #cards * { visibility: visible !important; }
  #cards { position: absolute; left: 0; top: 0; width: 100%; }
  #cards .report-card { box-shadow: none !important; border: 0 !important; break-after: page; }
  @page { margin: 12mm; }
}`;

const FILTERS = [
  { id: "all", label: "All" },
  { id: "M", label: "Male" },
  { id: "F", label: "Female" },
] as const;

/**
 * Report cards (SF9) of the advisory class: pick a learner on the left to
 * see their card, or print every card at once.
 */
export default async function ReportCardsPage({
  searchParams,
}: {
  searchParams: Promise<{ sex?: string; l?: string; all?: string }>;
}) {
  const q = await searchParams;
  const sex = q.sex === "M" || q.sex === "F" ? q.sex : "all";
  const [y, head] = await Promise.all([
    api.advisory.yearEnd(),
    api.advisory.signatory(),
  ]);
  const list = y.rows.filter((r) => sex === "all" || r.sex === sex);
  const picked = list.find((r) => r.id === q.l) ?? list[0];
  const all = q.all === "1";
  const href = (p: { sex?: string; l?: string; all?: boolean }) => {
    const u = new URLSearchParams();
    const s = p.sex ?? sex;
    if (s !== "all") u.set("sex", s);
    if (p.l) u.set("l", p.l);
    if (p.all) u.set("all", "1");
    const t = u.toString();
    return t ? `?${t}` : "?";
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />
      <div className="print:hidden">
        <Link
          href="/teacher/advisory"
          className="text-brand text-sm font-semibold hover:underline"
        >
          ← Advisory
        </Link>
        <PageHeader
          title="Report cards (SF9)"
          subtitle={`Grade ${y.room.gradeLevel} – ${y.room.name}. Pick a learner to see their card, or print them all.`}
        />
      </div>

      <div className="grid gap-4 rounded-2xl bg-[#0b2350] p-4 md:grid-cols-[260px_1fr] print:block print:bg-transparent print:p-0">
        <aside className="h-fit space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-white print:hidden">
          <p className="text-sm font-extrabold text-white">Learners to print</p>
          <div className="flex gap-1.5 text-xs font-bold">
            {FILTERS.map((f) => (
              <Link
                key={f.id}
                href={href({ sex: f.id, all })}
                scroll={false}
                className={`rounded-lg px-2.5 py-1 ${f.id === sex ? "bg-sky-500 text-white" : "bg-white/10 text-slate-200 hover:bg-white/20"}`}
              >
                {f.label}
              </Link>
            ))}
          </div>
          <p className="text-xs text-slate-400">
            {list.length} learner{list.length === 1 ? "" : "s"}
          </p>
          <ul className="max-h-[60vh] space-y-0.5 overflow-y-auto text-sm">
            {list.map((r, i) => (
              <li key={r.id}>
                <Link
                  href={href({ l: r.id })}
                  scroll={false}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 ${!all && r.id === picked?.id ? "bg-white font-bold text-[#0b2350]" : "text-slate-100 hover:bg-white/10"}`}
                >
                  <span className="truncate">
                    <span className="mr-1.5 text-xs text-slate-400">
                      {i + 1}.
                    </span>
                    {r.name}
                  </span>
                  <span className="shrink-0 text-xs text-slate-400">
                    {r.ga ?? "—"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {list.length > 0 && (
            <Link
              href={href({ all: true })}
              scroll={false}
              className="block rounded-xl bg-sky-500 px-3 py-2 text-center text-sm font-bold text-white hover:opacity-90"
            >
              🖨️ Print {list.length} report card{list.length === 1 ? "" : "s"}
            </Link>
          )}
          <p className="text-xs text-slate-400">
            One page per learner. The number beside each name is the general
            average.
          </p>
        </aside>

        <section className="min-w-0 space-y-3">
          {list.length === 0 ? (
            <p className="text-sm text-slate-400">No learners here yet.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                <p className="text-sm font-bold text-white">
                  {all
                    ? `All ${list.length} report cards`
                    : `Preview: ${picked!.name}`}
                </p>
                <div className="flex items-center gap-3 text-sm">
                  {!all && (
                    <Link
                      href={`/teacher/advisory/learner/${picked!.id}/sf10`}
                      className="font-semibold text-sky-300 hover:underline"
                    >
                      SF10
                    </Link>
                  )}
                  {all && (
                    <Link
                      href={href({ l: picked?.id })}
                      scroll={false}
                      className="font-semibold text-sky-300 hover:underline"
                    >
                      Back to one card
                    </Link>
                  )}
                  <PrintButton />
                </div>
              </div>
              <div id="cards" className="space-y-6">
                {(all ? list : [picked!]).map((r) => (
                  <ReportCardSheet key={r.id} studentId={r.id} head={head} />
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
