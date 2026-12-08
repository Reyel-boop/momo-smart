import { type Metadata } from "next";
import Link from "next/link";

import { PrintButton } from "~/app/teacher/grades/student/[studentId]/print-button";
import { api } from "~/trpc/server";
import { LearnerInfoForm } from "./info-form";
import { LearnerSubjects } from "./subjects";

export const metadata: Metadata = { title: "Learner · Momo Smart" };
export const dynamic = "force-dynamic";

const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #att-report, #att-report * { visibility: visible !important; }
  #att-report { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; border: 0 !important; }
  @page { margin: 12mm; }
}`;

const MONTH = (ym: string) =>
  new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-PH", { month: "long", year: "numeric", timeZone: "UTC" });
const DAY = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const LABEL: Record<string, string> = { ABSENT: "Absent", TARDY: "Late", EXCUSED: "Excused", PRESENT: "Present" };
const CHIP: Record<string, string> = {
  ABSENT: "bg-rose-100 text-rose-800",
  TARDY: "bg-amber-100 text-amber-800",
  EXCUSED: "bg-sky-100 text-sky-800",
};

/** One learner's attendance for the school year (adviser only). */
export default async function LearnerAttendancePage({ params }: { params: Promise<{ studentId: string }> }) {
  const { studentId } = await params;
  const r = await api.advisory.learnerReport({ studentId });
  const total = r.months.reduce(
    (s, m) => ({
      days: s.days + m.days,
      present: s.present + m.PRESENT + m.TARDY,
      late: s.late + m.TARDY,
      absent: s.absent + m.ABSENT + m.EXCUSED,
    }),
    { days: 0, present: 0, late: 0, absent: 0 },
  );
  const rate = total.days ? Math.round((total.present / total.days) * 1000) / 10 : null;
  const cell = "border-line border-b px-3 py-2 text-center";

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link href="/teacher/advisory" className="text-brand text-sm font-semibold hover:underline">
          ← Advisory
        </Link>
        <PrintButton />
      </div>

      <LearnerInfoForm studentId={studentId} />

      <LearnerSubjects studentId={studentId} />

      <div id="att-report" className="border-line bg-surface shadow-card space-y-5 rounded-2xl border p-6">
        <div>
          <p className="text-muted text-xs font-bold tracking-wide uppercase">
            Attendance report · S.Y. {r.schoolYear}
          </p>
          <h1 className="text-ink mt-1 text-2xl font-extrabold">{r.learner.name}</h1>
          <p className="text-muted text-sm">
            LRN {r.learner.lrn} · Grade {r.room.gradeLevel} – {r.room.name}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["School days", total.days, "text-ink"],
            ["Present", total.present, "text-emerald-700"],
            ["Absent", total.absent, total.absent ? "text-rose-700" : "text-ink"],
            ["Late", total.late, total.late ? "text-amber-700" : "text-ink"],
          ].map(([label, value, tone]) => (
            <div key={label as string} className="bg-canvas rounded-xl p-4 text-center">
              <p className={`text-3xl font-black ${tone as string}`}>{value}</p>
              <p className="text-muted text-xs font-bold">{label}</p>
            </div>
          ))}
        </div>
        {rate !== null && (
          <p className="text-ink text-sm">
            Attendance rate: <b className={rate < 90 ? "text-rose-700" : "text-emerald-700"}>{rate}%</b>
            {rate < 90 ? " (below 90% — consider talking with the parent)" : ""}
          </p>
        )}

        <div>
          <h2 className="text-ink font-extrabold">By month</h2>
          {r.months.length === 0 ? (
            <p className="text-muted mt-1 text-sm">No attendance taken yet this school year.</p>
          ) : (
            <table className="mt-2 w-full border-collapse text-sm">
              <thead>
                <tr className="bg-canvas text-muted text-xs font-bold">
                  <th className={`${cell} text-left`}>Month</th>
                  <th className={cell}>School days</th>
                  <th className={cell}>Present</th>
                  <th className={cell}>Late</th>
                  <th className={cell}>Absent</th>
                </tr>
              </thead>
              <tbody>
                {r.months.map((m) => (
                  <tr key={m.month}>
                    <td className={`${cell} text-ink text-left font-semibold`}>{MONTH(m.month)}</td>
                    <td className={cell}>{m.days}</td>
                    <td className={cell}>{m.PRESENT + m.TARDY}</td>
                    <td className={cell}>{m.TARDY || ""}</td>
                    <td className={`${cell} ${m.ABSENT + m.EXCUSED ? "font-bold text-rose-700" : ""}`}>{m.ABSENT + m.EXCUSED || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div>
          <h2 className="text-ink font-extrabold">Days absent or late</h2>
          {r.notPresent.length === 0 ? (
            <p className="text-muted mt-1 text-sm">None. 🎉</p>
          ) : (
            <ul className="mt-2 flex flex-wrap gap-2">
              {r.notPresent.map((d) => (
                <li key={d.date} className={`rounded-lg px-2.5 py-1 text-xs font-bold ${CHIP[d.status] ?? "bg-canvas"}`}>
                  {DAY(d.date)} · {LABEL[d.status]}
                  {d.status === "TARDY" && d.at
                    ? ` ${new Date(d.at).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" })}`
                    : ""}
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="text-muted text-[11px]">Made in Momo Smart from the adviser&apos;s daily attendance.</p>
      </div>
    </div>
  );
}
