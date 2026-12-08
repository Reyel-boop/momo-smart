import { type Metadata } from "next";
import Link from "next/link";

import { api } from "~/trpc/server";
import { QrSheet } from "./qr-sheet";

export const metadata: Metadata = { title: "Print QR codes · Momo Smart" };
export const dynamic = "force-dynamic";

/** All learners' attendance QR codes on one printable sheet (cut-out cards). */
export default async function PrintQrPage() {
  const { room, learners } = await api.advisory.qrSheet();
  const males = learners.filter((l) => l.sex === "M");
  const females = learners.filter((l) => l.sex === "F");
  const others = learners.filter((l) => l.sex !== "M" && l.sex !== "F");
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/teacher/advisory" className="text-brand text-sm font-semibold hover:underline">
          ← Advisory
        </Link>
      </div>
      <QrSheet
        section={`Grade ${room.gradeLevel} – ${room.name}`}
        learners={[...males, ...females, ...others].map(({ id, name, lrn, code }) => ({ id, name, lrn, code }))}
      />
    </div>
  );
}
