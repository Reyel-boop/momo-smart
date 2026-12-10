import { type Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "~/app/_components/page-header";
import { api } from "~/trpc/server";

export const metadata: Metadata = { title: "Anecdotal records · Momo Smart" };
export const dynamic = "force-dynamic";

/** Every advisee, to open and write their anecdotal record. */
export default async function AnecdotalListPage() {
  const a = await api.advisory.anecdoteCounts();
  const groups = [
    { label: "MALE", list: a.learners.filter((l) => l.sex === "M") },
    { label: "FEMALE", list: a.learners.filter((l) => l.sex === "F") },
    {
      label: "SEX NOT SET",
      list: a.learners.filter((l) => l.sex !== "M" && l.sex !== "F"),
    },
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader
        title="Anecdotal records"
        subtitle={`Grade ${a.room.gradeLevel} – ${a.room.name}. Tap a learner to write what happened and print their record.`}
      />
      <Link
        href="/teacher/advisory"
        className="text-brand text-sm font-semibold hover:underline"
      >
        ← School Forms
      </Link>
      {groups.map((g) =>
        g.list.length === 0 ? null : (
          <section key={g.label} className="space-y-2">
            <h2 className="text-xs font-extrabold tracking-wider text-slate-700">
              {g.label} ({g.list.length})
            </h2>
            <ul className="border-line bg-surface divide-line divide-y rounded-2xl border">
              {g.list.map((l, i) => (
                <li key={l.id}>
                  <Link
                    href={`/teacher/advisory/anecdotal/${l.id}`}
                    className="hover:bg-canvas flex items-center justify-between gap-3 px-5 py-3"
                  >
                    <span className="text-ink font-semibold">
                      <span className="text-muted mr-2 text-xs">{i + 1}.</span>
                      {l.name}
                    </span>
                    <span className="text-muted text-xs">
                      {l.count === 0
                        ? "no entries"
                        : `${l.count} entr${l.count === 1 ? "y" : "ies"}`}{" "}
                      ›
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ),
      )}
    </div>
  );
}
