import { type Metadata } from "next";
import Link from "next/link";

import { api } from "~/trpc/server";
import { AddChild } from "./add-child";

export const metadata: Metadata = { title: "My child · Momo Smart" };
export const dynamic = "force-dynamic";

const DAY = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const TIME = (d: Date | string) =>
  new Date(d).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" });
const STATUS: Record<string, { label: string; tone: string }> = {
  PRESENT: { label: "Present", tone: "bg-emerald-100 text-emerald-800" },
  TARDY: { label: "Late", tone: "bg-amber-100 text-amber-800" },
  ABSENT: { label: "Absent", tone: "bg-rose-100 text-rose-800" },
  EXCUSED: { label: "Excused", tone: "bg-sky-100 text-sky-800" },
};

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-line bg-surface shadow-card rounded-2xl border p-5">
      <h2 className="text-ink text-lg font-extrabold">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** The parent's view of one child: today, grades, attendance, missing work. */
export default async function ParentHome({ searchParams }: { searchParams: Promise<{ child?: string }> }) {
  const { child: wanted } = await searchParams;
  const kids = await api.parent.children();
  if (kids.length === 0) {
    return (
      <Box title="Add your child">
        <p className="text-muted mb-3 text-sm">Type the parent code from your child&apos;s class adviser.</p>
        <AddChild />
      </Box>
    );
  }
  const kid = kids.find((k) => k.id === wanted) ?? kids[0]!;
  const d = await api.parent.child({ studentId: kid.id });
  const today = d.attendance.today;
  const rate = d.attendance.days ? Math.round((d.attendance.present / d.attendance.days) * 1000) / 10 : null;

  return (
    <div className="space-y-5">
      {kids.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {kids.map((k) => (
            <Link
              key={k.id}
              href={`?child=${k.id}`}
              className={`rounded-full px-4 py-2 text-sm font-bold ${k.id === kid.id ? "bg-navy text-white" : "bg-surface border-line text-ink border"}`}
            >
              {k.name.split(" ")[0]}
            </Link>
          ))}
        </div>
      )}

      <div>
        <h1 className="text-ink text-2xl font-extrabold">{kid.name}</h1>
        <p className="text-muted text-sm">
          Grade {kid.gradeLevel}
          {kid.section ? ` – ${kid.section}` : ""}
        </p>
      </div>

      <section className={`rounded-2xl p-5 ${today ? (STATUS[today.status]?.tone ?? "bg-surface") : "bg-surface border-line border"}`}>
        <p className="text-xs font-bold tracking-wide uppercase opacity-80">Today</p>
        <p className="mt-1 text-lg font-extrabold">
          {today
            ? `${STATUS[today.status]?.label ?? today.status}${today.scannedAt ? ` · arrived ${TIME(today.scannedAt)}` : ""}`
            : "Attendance not taken yet today."}
        </p>
      </section>

      <Box title="Grades">
        {!d.report ? (
          <p className="text-muted text-sm">No grades yet.</p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="text-muted border-line border-b text-xs font-bold">
                    <th className="py-2 text-left">Subject</th>
                    <th className="py-2 text-center">Term 1</th>
                    <th className="py-2 text-center">Term 2</th>
                    <th className="py-2 text-center">Term 3</th>
                    <th className="py-2 text-center">Final</th>
                  </tr>
                </thead>
                <tbody>
                  {d.report.rows
                    .filter((r) => r.inMomo)
                    .map((r) => (
                      <tr key={r.key} className="border-line border-b">
                        <td className="text-ink py-2 pr-2 font-semibold">{r.name}</td>
                        {r.singleTerm ? (
                          <td colSpan={3} className="py-2 text-center">
                            {r.terms[0] ?? "—"} <span className="text-muted text-xs">(one-term subject)</span>
                          </td>
                        ) : (
                          r.terms.map((g, i) => (
                            <td key={i} className={`py-2 text-center ${g !== null && g < 75 ? "font-bold text-rose-700" : ""}`}>
                              {g ?? "—"}
                            </td>
                          ))
                        )}
                        <td className={`py-2 text-center font-black ${r.final !== null && r.final < 75 ? "text-rose-700" : "text-ink"}`}>
                          {r.final ?? "—"}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <p className="text-muted mt-2 text-xs">
              75 is passing. A dash means no graded work yet. Grades follow DepEd Order No. 015, s. 2026.
              {d.report.generalAverage !== null ? ` General average: ${d.report.generalAverage}.` : ""}
            </p>
          </>
        )}
      </Box>

      <Box title="Attendance this school year">
        {d.attendance.days === 0 ? (
          <p className="text-muted text-sm">No attendance taken yet.</p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-canvas rounded-xl p-3">
                <p className="text-2xl font-black text-emerald-700">{d.attendance.present}</p>
                <p className="text-muted text-xs font-bold">Present</p>
              </div>
              <div className="bg-canvas rounded-xl p-3">
                <p className={`text-2xl font-black ${d.attendance.absent ? "text-rose-700" : "text-ink"}`}>{d.attendance.absent}</p>
                <p className="text-muted text-xs font-bold">Absent</p>
              </div>
              <div className="bg-canvas rounded-xl p-3">
                <p className={`text-2xl font-black ${d.attendance.late ? "text-amber-700" : "text-ink"}`}>{d.attendance.late}</p>
                <p className="text-muted text-xs font-bold">Late</p>
              </div>
            </div>
            {rate !== null && <p className="text-muted mt-2 text-sm">Attended {rate}% of {d.attendance.days} school days.</p>}
            {d.attendance.recent.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {d.attendance.recent.map((x) => (
                  <li key={x.date} className={`rounded-lg px-2.5 py-1 text-xs font-bold ${STATUS[x.status]?.tone ?? ""}`}>
                    {DAY(x.date)} · {STATUS[x.status]?.label}
                    {x.status === "TARDY" && x.at ? ` ${TIME(x.at)}` : ""}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Box>

      <Box title={`Missing work (${d.missing.length})`}>
        {d.missing.length === 0 ? (
          <p className="text-sm font-semibold text-emerald-700">Nothing missing. 🎉</p>
        ) : (
          <ul className="divide-line divide-y">
            {d.missing.map((m) => (
              <li key={m.id} className="py-2">
                <p className="text-ink text-sm font-semibold">{m.title}</p>
                <p className="text-muted text-xs">
                  {m.subject}
                  {m.due ? ` · was due ${new Date(m.due).toLocaleDateString("en-PH", { month: "short", day: "numeric", timeZone: "Asia/Manila" })}` : " · not finished yet"}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Box>

      <Box title="Add another child">
        <AddChild />
      </Box>
    </div>
  );
}
