import { type Metadata } from "next";
import Link from "next/link";

import { PrintButton } from "~/app/teacher/grades/student/[studentId]/print-button";
import { api } from "~/trpc/server";

import { AddAnecdote, DeleteAnecdote } from "./entry-form";

export const metadata: Metadata = { title: "Anecdotal record · Momo Smart" };
export const dynamic = "force-dynamic";

const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #anecdotal, #anecdotal * { visibility: visible !important; }
  #anecdotal { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; border: 0 !important; }
  @page { margin: 12mm; }
}`;

const day = (d: Date) =>
  d.toLocaleDateString("en-PH", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
const time = (d: Date) =>
  d.toLocaleTimeString("en-PH", {
    timeZone: "Asia/Manila",
    hour: "numeric",
    minute: "2-digit",
  });

/** One learner's anecdotal record: add entries, then print. */
export default async function AnecdotalPage({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const { studentId } = await params;
  const r = await api.advisory.anecdotes({ studentId });
  const cell = "border border-slate-500 px-2 py-1.5 align-top";
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <style>{PRINT_CSS}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/teacher/advisory/anecdotal"
          className="text-brand text-sm font-semibold hover:underline"
        >
          ← Anecdotal records
        </Link>
        <PrintButton />
      </div>

      <div className="print:hidden">
        <AddAnecdote studentId={r.learner.id} />
      </div>

      <div
        id="anecdotal"
        className="border-line rounded-2xl border bg-white p-6 text-slate-900"
      >
        <div className="text-center">
          <p className="text-xs">
            Republic of the Philippines · Department of Education
          </p>
          <p className="text-sm font-bold uppercase">{r.school?.name}</p>
          {r.school?.address && <p className="text-xs">{r.school.address}</p>}
          <p className="mt-3 text-lg font-extrabold tracking-wide">
            ANECDOTAL RECORD
          </p>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
          <p>
            Name of Learner:{" "}
            <b className="border-b border-slate-500 px-1">{r.learner.name}</b>
          </p>
          <p>
            LRN:{" "}
            <b className="border-b border-slate-500 px-1">{r.learner.lrn}</b>
          </p>
          <p>
            Grade &amp; Section:{" "}
            <b className="border-b border-slate-500 px-1">
              Grade {r.room.gradeLevel} – {r.room.name}
            </b>
          </p>
          <p>
            Sex:{" "}
            <b className="border-b border-slate-500 px-1">
              {r.learner.sex === "M"
                ? "Male"
                : r.learner.sex === "F"
                  ? "Female"
                  : ""}
            </b>
          </p>
          <p className="col-span-2">
            Class Adviser:{" "}
            <b className="border-b border-slate-500 px-1">{r.adviser}</b>
          </p>
        </div>

        <table className="mt-4 w-full border-collapse text-xs">
          <thead className="bg-slate-100 text-center font-bold">
            <tr>
              <th className={`${cell} w-24`}>Date / Time</th>
              <th className={`${cell} w-28`}>Place</th>
              <th className={cell}>What happened (observation)</th>
              <th className={cell}>Comment / Interpretation</th>
              <th className={cell}>Action taken</th>
              <th className={`${cell} w-24`}>Signature</th>
            </tr>
          </thead>
          <tbody>
            {r.entries.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className={`${cell} h-16 text-center text-slate-500`}
                >
                  No entries yet.
                </td>
              </tr>
            )}
            {r.entries.map((e) => (
              <tr key={e.id}>
                <td className={`${cell} whitespace-nowrap`}>
                  {day(e.date)}
                  <br />
                  {time(e.date)}
                  <DeleteAnecdote id={e.id} />
                </td>
                <td className={cell}>{e.place}</td>
                <td className={`${cell} whitespace-pre-wrap`}>{e.incident}</td>
                <td className={`${cell} whitespace-pre-wrap`}>
                  {e.interpretation}
                </td>
                <td className={`${cell} whitespace-pre-wrap`}>
                  {e.actionTaken}
                </td>
                <td className={cell} />
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-12 grid grid-cols-3 gap-6 text-center text-xs">
          {[
            "Class Adviser",
            "Guidance Counselor / Designate",
            "Parent / Guardian",
          ].map((who, i) => (
            <div key={who}>
              <p className="border-b border-slate-600 pb-0.5 font-bold uppercase">
                {i === 0 ? r.adviser : " "}
              </p>
              <p>{who}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
