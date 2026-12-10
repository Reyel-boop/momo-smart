import { type Metadata } from "next";

import { EncodingSchedule } from "./schedule";

export const metadata: Metadata = { title: "Grade encoding · Momo Smart" };
export const dynamic = "force-dynamic";

export default function EncodingPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-ink text-2xl font-extrabold">
          🗓️ Grade encoding schedule
        </h1>
        <p className="text-muted text-sm">
          Teachers can type grades for a term only while its window is open.
          With no schedule set, they can type anytime.
        </p>
      </div>
      <EncodingSchedule />
    </div>
  );
}
