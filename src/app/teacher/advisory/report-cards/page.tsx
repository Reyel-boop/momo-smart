import { type Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "~/app/_components/page-header";
import { api } from "~/trpc/server";

export const metadata: Metadata = { title: "Report cards · Momo Smart" };
export const dynamic = "force-dynamic";

/** Every advisee's report card (SF9), one tap each. */
export default async function ReportCardsPage() {
  const y = await api.advisory.yearEnd();
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader title="Report cards (SF9) and SF10" subtitle={`Grade ${y.room.gradeLevel} – ${y.room.name}. Tap a learner to open and print their report card.`} />
      <Link href="/teacher/advisory" className="text-brand text-sm font-semibold hover:underline">
        ← Advisory
      </Link>
      {[
        { label: "MALE", has: (x: string | null) => x === "M" },
        { label: "FEMALE", has: (x: string | null) => x === "F" },
        { label: "SEX NOT SET", has: (x: string | null) => x !== "M" && x !== "F" },
      ].map((g) => {
        const list = y.rows.filter((r) => g.has(r.sex));
        if (list.length === 0) return null;
        return (
          <section key={g.label} className="space-y-2">
            <h2 className="text-xs font-extrabold tracking-wider text-slate-700">
              {g.label} ({list.length})
            </h2>
            <ul className="border-line bg-surface divide-line divide-y rounded-2xl border">
              {list.map((r, i) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <span className="text-ink font-semibold">
                    <span className="text-muted mr-2 text-xs">{i + 1}.</span>
                    {r.name}
                    <span className="text-muted ml-2 text-xs font-normal">{r.ga !== null ? `GA ${r.ga}` : "no grades yet"}</span>
                  </span>
                  <span className="flex gap-2">
                    <Link href={`/teacher/grades/student/${r.id}`} className="border-line text-ink hover:bg-canvas rounded-lg border px-3 py-1.5 text-sm font-bold">
                      SF9
                    </Link>
                    <Link href={`/teacher/advisory/learner/${r.id}/sf10`} className="border-line text-ink hover:bg-canvas rounded-lg border px-3 py-1.5 text-sm font-bold">
                      SF10
                    </Link>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
