import { type Metadata } from "next";
import Link from "next/link";

import { PrintButton } from "~/app/teacher/grades/student/[studentId]/print-button";
import { Signatory } from "~/app/_components/signatory";
import { api } from "~/trpc/server";

export const metadata: Metadata = { title: "School Form 2 · Momo Smart" };
export const dynamic = "force-dynamic";

/** Only the form is printed, on landscape legal paper. */
const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #sf2, #sf2 * { visibility: visible !important; }
  #sf2 { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; border: 0 !important; padding: 0 !important; }
  @page { size: legal landscape; margin: 7mm; }
}
@media screen {
  #sf2 { background: #0b2350 !important; color: #e2e8f0 !important; border-radius: 16px; }
  #sf2 th, #sf2 td, #sf2 .border, #sf2 .border-b { border-color: rgba(255,255,255,0.16) !important; }
  #sf2 .bg-slate-100 { background: rgba(255,255,255,0.06) !important; color: #fff; }
  #sf2 .bg-slate-200 { background: rgba(255,255,255,0.13) !important; }
  #sf2 td[title="Late"] { background: linear-gradient(to bottom, #fbbf24 50%, transparent 50%) !important; }
  #sf2 .text-slate-500 { color: #94a3b8 !important; }
  #sf2 input { color: #fff; }
  #sf2 input:hover, #sf2 input:focus { background: rgba(255,255,255,0.1) !important; }
  #sf2 tbody tr:hover td { background-color: rgba(255,255,255,0.04); }
}`;

const DOW = ["", "M", "T", "W", "TH", "F", ""];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const cell = "border border-slate-500 px-0.5 py-0.5 text-center";

type Learner = { id: string; name: string; lrn: string; sex: string | null; days: Record<string, string> };

/** A learner's mark for one day: blank present, x absent, upper half shaded late. */
function Mark({ status, school }: { status: string | undefined; school: boolean }) {
  if (!school) return <td className={`${cell} bg-slate-200`} />;
  if (status === "ABSENT" || status === "EXCUSED") return <td className={`${cell} font-bold`}>x</td>;
  if (status === "TARDY")
    return <td className={cell} style={{ background: "linear-gradient(to bottom, #334155 50%, transparent 50%)" }} title="Late" />;
  return <td className={cell} />;
}

/** School Form 2 (SF2): Daily Attendance Report of Learners, one month. */
export default async function Sf2Page({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { month: q } = await searchParams;
  const month = q && /^\d{4}-\d{2}$/.test(q) ? q : new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" }).slice(0, 7);
  const [data, head] = await Promise.all([
    api.advisory.sf2({ month }),
    api.advisory.signatory(),
  ]);
  const [y, m] = month.split("-").map(Number) as [number, number];
  const prev = new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7);
  const next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 7);
  const schoolYear = m >= 6 ? `${y}–${y + 1}` : `${y - 1}–${y}`;
  const schoolDays = new Set(data.schoolDays);
  const days = data.weekdays;

  const males = data.learners.filter((l) => l.sex === "M");
  const females = data.learners.filter((l) => l.sex === "F");
  const unknown = data.learners.filter((l) => l.sex !== "M" && l.sex !== "F");

  const present = (group: Learner[], d: string) =>
    group.filter((l) => l.days[d] === "PRESENT" || l.days[d] === "TARDY").length;
  const absences = (l: Learner) => data.schoolDays.filter((d) => l.days[d] === "ABSENT" || l.days[d] === "EXCUSED").length;
  const presents = (l: Learner) => data.schoolDays.filter((d) => l.days[d] === "PRESENT" || l.days[d] === "TARDY").length;
  const tardies = (l: Learner) => data.schoolDays.filter((d) => l.days[d] === "TARDY").length;
  // 5 or more school days absent in a row this month.
  const fiveInARow = (l: Learner) => {
    let run = 0;
    for (const d of data.schoolDays) {
      run = l.days[d] === "ABSENT" ? run + 1 : 0;
      if (run >= 5) return true;
    }
    return false;
  };

  const registered = data.learners.length;
  const dailyTotal = data.schoolDays.reduce((sum, d) => sum + present(data.learners, d), 0);
  const ada = data.schoolDays.length ? dailyTotal / data.schoolDays.length : 0;
  const pct = registered ? (ada / registered) * 100 : 0;
  const adaBy = (g: Learner[]) => (data.schoolDays.length ? data.schoolDays.reduce((s, d) => s + present(g, d), 0) / data.schoolDays.length : 0);

  const rows = (group: Learner[], start: number) =>
    group.map((l, i) => (
      <tr key={l.id}>
        <td className={cell}>{start + i + 1}</td>
        <td className={`${cell} px-1 text-left whitespace-nowrap`}>{l.name}</td>
        {days.map((d) => (
          <Mark key={d} status={l.days[d]} school={schoolDays.has(d)} />
        ))}
        <td className={`${cell} font-bold`}>{absences(l) || ""}</td>
        <td className={cell}>{presents(l) || ""}</td>
        <td className={`${cell} font-bold`}>{tardies(l) || ""}</td>
        <td className={`${cell} px-1 text-left text-[8px]`}>{fiveInARow(l) ? "5+ days absent in a row" : ""}</td>
      </tr>
    ));
  const totalRow = (label: string, group: Learner[], strong = false) => (
    <tr className={strong ? "bg-slate-200 font-black" : "bg-slate-100 font-bold"}>
      <td className={cell} />
      <td className={`${cell} px-1 text-left`}>{label}</td>
      {days.map((d) => (
        <td key={d} className={cell}>
          {schoolDays.has(d) ? present(group, d) : ""}
        </td>
      ))}
      <td className={cell}>{group.reduce((s, l) => s + absences(l), 0) || ""}</td>
      <td className={cell}>{group.reduce((s, l) => s + presents(l), 0) || ""}</td>
      <td className={cell}>{group.reduce((s, l) => s + tardies(l), 0) || ""}</td>
      <td className={cell} />
    </tr>
  );

  return (
    <div className="mx-auto max-w-[1400px] space-y-4">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Link href="/teacher/advisory" className="text-brand hover:underline">
            ← Advisory
          </Link>
          <span className="text-muted">·</span>
          <Link href={`?month=${prev}`} className="text-brand hover:underline">
            ‹ {MONTHS[(m + 10) % 12]}
          </Link>
          <span className="text-ink font-extrabold">
            {MONTHS[m - 1]} {y}
          </span>
          <Link href={`?month=${next}`} className="text-brand hover:underline">
            {MONTHS[m % 12]} ›
          </Link>
        </div>
        <PrintButton />
      </div>
      {unknown.length > 0 && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800 print:hidden">
          {unknown.length} learner(s) have no sex set, so they are listed separately at the bottom. Set M or F on the Advisory page.
        </p>
      )}

      <div id="sf2" className="overflow-x-auto bg-white p-4 text-[9px] text-slate-900 shadow-sm">
        <p className="text-center text-sm font-black">School Form 2 (SF2) Daily Attendance Report of Learners</p>
        <p className="mb-2 text-center text-[9px] italic">
          (This replaces Form 1, Form 2 &amp; STS Form 4 – Absenteeism and Dropout Profile)
        </p>
        <div className="mb-2 grid grid-cols-6 gap-x-3 gap-y-1 text-[10px]">
          <p>School ID: <b className="border-b border-slate-500 px-2">{data.school?.depedId ?? " "}</b></p>
          <p>School Year: <b className="border-b border-slate-500 px-2">{schoolYear}</b></p>
          <p className="col-span-2">Report for the Month of: <b className="border-b border-slate-500 px-2">{MONTHS[m - 1]} {y}</b></p>
          <p className="col-span-2" />
          <p className="col-span-2">Name of School: <b className="border-b border-slate-500 px-2">{data.school?.name}</b></p>
          <p>Grade Level: <b className="border-b border-slate-500 px-2">{data.room.gradeLevel}</b></p>
          <p className="col-span-2">Section: <b className="border-b border-slate-500 px-2">{data.room.name}</b></p>
        </div>

        <div className="flex gap-3">
          <table className="border-collapse">
            <thead>
              <tr className="bg-slate-100">
                <th className={cell} rowSpan={2}>No.</th>
                <th className={`${cell} min-w-[150px]`} rowSpan={2}>
                  LEARNER&apos;S NAME
                  <br />
                  (Last Name, First Name, Middle Name)
                </th>
                {days.map((d) => (
                  <th key={d} className={`${cell} w-[18px] ${schoolDays.has(d) ? "" : "bg-slate-200"}`}>
                    {Number(d.slice(8))}
                  </th>
                ))}
                <th className={cell} colSpan={3}>Total for the Month</th>
                <th className={cell} rowSpan={2}>REMARKS</th>
              </tr>
              <tr className="bg-slate-100">
                {days.map((d) => (
                  <th key={d} className={`${cell} ${schoolDays.has(d) ? "" : "bg-slate-200"}`}>
                    {DOW[new Date(`${d}T00:00:00Z`).getUTCDay()]}
                  </th>
                ))}
                <th className={cell}>ABSENT</th>
                <th className={cell}>PRESENT</th>
                <th className={cell}>TARDY</th>
              </tr>
            </thead>
            <tbody>
              {rows(males, 0)}
              {totalRow("◀ MALE | TOTAL Per Day ▶", males)}
              {rows(females, 0)}
              {totalRow("◀ FEMALE | TOTAL Per Day ▶", females)}
              {unknown.length > 0 && rows(unknown, 0)}
              {unknown.length > 0 && totalRow("◀ SEX NOT SET | TOTAL ▶", unknown)}
              {totalRow("Combined TOTAL PER DAY", data.learners, true)}
            </tbody>
          </table>

          <div className="w-[260px] shrink-0 space-y-2">
            <div className="border border-slate-500 p-2 text-[8.5px] leading-snug">
              <p className="font-bold">GUIDELINES</p>
              <p>Blank = present; x = absent; upper half shaded = tardy (late). Grey columns are days without classes.</p>
              <p>Average Daily Attendance = total daily attendance ÷ number of school days.</p>
              <p>Percentage of Attendance = Average Daily Attendance ÷ registered learners × 100.</p>
            </div>
            <table className="w-full border-collapse text-[9px]">
              <thead>
                <tr className="bg-slate-100">
                  <th className={`${cell} text-left`}>Month: {MONTHS[m - 1]}</th>
                  <th className={cell}>No. of days of classes: {data.schoolDays.length}</th>
                  <th className={cell} colSpan={2}>Summary</th>
                </tr>
                <tr className="bg-slate-100">
                  <th className={cell} />
                  <th className={cell}>M</th>
                  <th className={cell}>F</th>
                  <th className={cell}>TOTAL</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Registered learners as of end of the month", males.length, females.length, registered],
                  ["Average Daily Attendance", adaBy(males).toFixed(1), adaBy(females).toFixed(1), ada.toFixed(1)],
                  [
                    "Percentage of Attendance for the month",
                    males.length ? `${((adaBy(males) / males.length) * 100).toFixed(1)}%` : "",
                    females.length ? `${((adaBy(females) / females.length) * 100).toFixed(1)}%` : "",
                    registered ? `${pct.toFixed(1)}%` : "",
                  ],
                  [
                    "Number of learners absent for 5 consecutive days",
                    males.filter(fiveInARow).length,
                    females.filter(fiveInARow).length,
                    data.learners.filter(fiveInARow).length,
                  ],
                  ["Enrolment as of 1st Friday of June", "", "", ""],
                  ["Late enrolment during the month", "", "", ""],
                  ["Drop out", "", "", ""],
                  ["Transferred out", "", "", ""],
                  ["Transferred in", "", "", ""],
                ].map(([label, a, b, c]) => (
                  <tr key={String(label)}>
                    <td className={`${cell} px-1 text-left`}>{label}</td>
                    <td className={cell}>{a}</td>
                    <td className={cell}>{b}</td>
                    <td className={`${cell} font-bold`}>{c}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pt-2 text-[9px]">
              <p>I certify that this is a true and correct report.</p>
              <div className="mt-6 border-b border-slate-600 text-center font-bold">{data.adviser}</div>
              <p className="text-center">(Signature of Teacher over Printed Name)</p>
              <p className="mt-4">Attested by:</p>
              <Signatory name={head.name} title={head.title} />
              <p className="text-center">(Signature of School Head over Printed Name)</p>
            </div>
          </div>
        </div>
        <p className="mt-2 text-[8px] text-slate-500">Made in Momo Smart from the adviser&apos;s daily QR attendance.</p>
      </div>
    </div>
  );
}
