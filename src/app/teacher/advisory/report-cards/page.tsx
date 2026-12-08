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
      <PageHeader title="Report cards (SF9)" subtitle={`Grade ${y.room.gradeLevel} – ${y.room.name}. Tap a learner to open and print their report card.`} />
      <Link href="/teacher/advisory" className="text-brand text-sm font-semibold hover:underline">
        ← Advisory
      </Link>
      <ul className="border-line bg-surface divide-line divide-y rounded-2xl border">
        {y.rows.map((r, i) => (
          <li key={r.id}>
            <Link href={`/teacher/grades/student/${r.id}`} className="hover:bg-canvas flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-ink font-semibold">
                <span className="text-muted mr-2 text-xs">{i + 1}.</span>
                {r.name}
              </span>
              <span className="text-muted text-sm">
                {r.ga !== null ? `GA ${r.ga}` : "no grades yet"} · Open ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
