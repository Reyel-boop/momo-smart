"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Window = { term: number; opensAt: Date; closesAt: Date };

const day = (d: Date) =>
  d.toLocaleDateString("en-PH", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

function left(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d}d ${pad(h)}:${pad(m)}:${pad(sec)}`;
}

/** The admin's grade-encoding window: which term is open and time left. */
export function EncodingCard({ windows }: { windows: Window[] }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (windows.length === 0) return null;
  const list = windows.map((w) => ({
    term: w.term,
    opensAt: new Date(w.opensAt),
    closesAt: new Date(w.closesAt),
  }));
  const open = list.find(
    (w) => w.opensAt.getTime() <= now && now <= w.closesAt.getTime(),
  );
  const next = list
    .filter((w) => w.opensAt.getTime() > now)
    .sort((a, b) => a.opensAt.getTime() - b.opensAt.getTime())[0];

  return (
    <div className="bg-navy-deep flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-4 text-white">
      <div className="min-w-0">
        <p className="text-[11px] font-bold tracking-widest text-white/60 uppercase">
          Grading period
        </p>
        <p className="mt-1 text-xl font-extrabold">
          {open
            ? `Term ${open.term} encoding is open`
            : next
              ? `Term ${next.term} encoding opens ${day(next.opensAt)}`
              : "Grade encoding is closed"}
        </p>
        <p className="mt-1 text-sm text-white/70">
          {open
            ? `Deadline: ${day(open.closesAt)}`
            : "You can still view your class records."}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {open && (
          <span className="rounded-lg bg-emerald-500/20 px-3 py-1.5 font-mono text-sm font-bold text-emerald-200">
            ⏱ {left(open.closesAt.getTime() - now)}
          </span>
        )}
        <Link
          href="/teacher/grades"
          className="bg-brand rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
        >
          Open Grade Encoding
        </Link>
      </div>
    </div>
  );
}
