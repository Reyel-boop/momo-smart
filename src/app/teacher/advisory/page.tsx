import { type Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "~/app/_components/page-header";
import { api } from "~/trpc/server";
import { AdvisoryDay, ClaimSection } from "./advisory-client";

export const metadata: Metadata = {
  title: "Advisory · School Forms · Momo Smart",
};
export const dynamic = "force-dynamic";

/** The adviser's daily QR attendance and School Form 2. */
export default async function AdvisoryPage({
  searchParams,
}: {
  searchParams: Promise<{ change?: string }>;
}) {
  const { change } = await searchParams;
  const { mine, rooms, today } = await api.advisory.mine();
  const choosing = !mine || change === "1";
  return (
    <div className="page-navy mx-auto max-w-6xl space-y-6">
      <PageHeader
        title={
          mine
            ? `Advisory: Grade ${mine.gradeLevel} – ${mine.name}`
            : "Advisory · School Forms"
        }
        subtitle="Scan each learner's Momo QR when they arrive, then tap Finish today: anyone not scanned is marked absent. School Form 2 (Daily Attendance Report of Learners) is made from these days."
      />
      {mine && (
        <div className="-mt-2">
          {choosing ? (
            <Link
              href="/teacher/advisory"
              className="border-line bg-surface text-ink hover:bg-canvas inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold shadow-sm transition"
            >
              ← Keep Grade {mine.gradeLevel} – {mine.name}
            </Link>
          ) : (
            <Link
              href="/teacher/advisory?change=1"
              className="border-brand bg-brand-soft text-brand hover:bg-brand inline-flex items-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm font-bold shadow-sm transition hover:text-white"
            >
              🔄 Change my advisory section
            </Link>
          )}
        </div>
      )}
      {!choosing ? (
        <AdvisoryDay today={today} />
      ) : (
        <ClaimSection
          rooms={rooms.map((r) => ({
            id: r.id,
            label: `Grade ${r.gradeLevel} – ${r.name}`,
            adviser:
              r.adviserId && r.adviserId !== mine?.id
                ? (r.adviser?.name ?? "another teacher")
                : null,
            mine: r.id === mine?.id,
            learners: r._count.students,
          }))}
        />
      )}
      <a
        href="/teacher/campusshield"
        target="_blank"
        rel="noopener noreferrer"
        className="border-line bg-surface hover:border-brand flex items-center gap-4 rounded-2xl border p-4 transition"
      >
        <span
          className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#f5a00f] text-xl"
          aria-hidden="true"
        >
          🛡️
        </span>
        <span className="min-w-0 flex-1">
          <span className="text-ink block font-extrabold">
            CampusShield Pro
          </span>
          <span className="text-muted block text-sm">
            Momo&apos;s companion campus security system, part of the same
            School Hub family. Opens in a new tab (it may take a minute to wake
            up).
          </span>
        </span>
        <span className="text-brand shrink-0 text-sm font-bold">Open ↗</span>
      </a>
    </div>
  );
}
