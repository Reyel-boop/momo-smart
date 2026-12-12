import { type Metadata } from "next";
import Link from "next/link";

import { PrintButton } from "~/app/teacher/grades/student/[studentId]/print-button";
import { SchoolInfoBox } from "~/app/_components/school-info-box";
import { Signatory } from "~/app/_components/signatory";
import { Sf1Cell } from "~/app/teacher/advisory/sf1/sf1-cell";
import { api } from "~/trpc/server";

export const metadata: Metadata = { title: "School Form 5 · Momo Smart" };
export const dynamic = "force-dynamic";

const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #sf5, #sf5 * { visibility: visible !important; }
  #sf5 { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; border: 0 !important; padding: 0 !important; }
  @page { size: legal portrait; margin: 9mm; }
}`;

const LEVELS = [
  { label: "Advancing (90–100)", test: (g: number) => g >= 90 },
  { label: "Benchmarking (80–89)", test: (g: number) => g >= 80 && g < 90 },
  { label: "Connecting (75–79)", test: (g: number) => g >= 75 && g < 80 },
  { label: "Developing (65–74)", test: (g: number) => g >= 65 && g < 75 },
  { label: "Emerging (below 65)", test: (g: number) => g < 65 },
];
const ACTIONS = ["Promoted", "Summer Remedial Class", "Retained"] as const;

/** School Form 5: Report on Promotion and Learning Progress & Achievement. */
export default async function Sf5Page() {
  const [y, head] = await Promise.all([
    api.advisory.yearEnd(),
    api.advisory.signatory(),
  ]);
  const cell = "border border-slate-500 px-1.5 py-1";
  const groups = [
    ["MALE", y.rows.filter((r) => r.sex === "M")],
    ["FEMALE", y.rows.filter((r) => r.sex === "F")],
    ["SEX NOT SET", y.rows.filter((r) => r.sex !== "M" && r.sex !== "F")],
  ] as const;
  const count = (sex: "M" | "F" | "T", test: (r: (typeof y.rows)[number]) => boolean) =>
    y.rows.filter((r) => (sex === "T" || r.sex === sex) && test(r)).length;
  let n = 0;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link href="/teacher/advisory" className="text-brand text-sm font-semibold hover:underline">
          ← Advisory
        </Link>
        <PrintButton />
      </div>
      <div id="sf5" className="form-navy overflow-x-auto bg-white p-5 text-[10px] text-slate-900 shadow-sm">
        <p className="text-center text-sm font-black">School Form 5 (SF5) Report on Promotion and Learning Progress &amp; Achievement</p>
        <p className="mb-3 text-center text-[9px] italic">Promotion per DepEd Order No. 015, s. 2026, Section VIII</p>
        <div className="mb-3 grid grid-cols-3 gap-2 text-[10px]">
          <p>School: <b>{y.school?.name}</b></p>
          <p className="flex gap-1">
            School ID:{" "}
            <b className="flex-1 border-b border-slate-500">
              <SchoolInfoBox field="depedId" label="School ID" value={y.school?.depedId ?? ""} className="text-left" />
            </b>
          </p>
          {(
            [
              ["region", "Region"],
              ["division", "Division"],
              ["district", "District"],
            ] as const
          ).map(([f, label]) => (
            <p key={f} className="flex gap-1">
              {label}:{" "}
              <b className="flex-1 border-b border-slate-500">
                <SchoolInfoBox field={f} label={label} value={y.school?.[f] ?? ""} className="text-left" />
              </b>
            </p>
          ))}
          <p>Grade Level: <b>{y.room.gradeLevel}</b></p>
          <p>Section: <b>{y.room.name}</b></p>
          <p className="col-span-2">Class Adviser: <b>{y.adviser}</b></p>
        </div>

        <div className="flex gap-4">
          <table className="flex-1 border-collapse">
            <thead>
              <tr className="bg-slate-100">
                <th className={cell}>No.</th>
                <th className={cell}>LRN</th>
                <th className={`${cell} text-left`}>LEARNER&apos;S NAME (Last Name, First Name, Middle Name)</th>
                <th className={cell}>GENERAL AVERAGE</th>
                <th className={cell}>ACTION TAKEN</th>
                <th className={cell}>Learning areas not passed</th>
                <th className={cell}>REMARKS</th>
              </tr>
            </thead>
            <tbody>
              {groups.map(([label, rows]) =>
                rows.length === 0
                  ? null
                  : [
                      <tr key={label} className="bg-slate-200 font-bold">
                        <td className={cell} colSpan={7}>{label}</td>
                      </tr>,
                      ...rows.map((r) => (
                        <tr key={r.id}>
                          <td className={`${cell} text-center`}>{++n}</td>
                          <td className={`${cell} text-center`}>{r.lrn}</td>
                          <td className={cell}>{r.name}</td>
                          <td className={`${cell} text-center font-bold`}>
                            {r.ga ?? ""}
                            {r.ga !== null && r.counted < r.totalSubjects ? "*" : ""}
                          </td>
                          <td className={`${cell} text-center`}>{r.action ?? "Incomplete"}</td>
                          <td className={cell}>{r.failed.join(", ")}</td>
                          <td className={cell}>
                            <Sf1Cell studentId={r.id} field="remarks" value={r.remarks} />
                          </td>
                        </tr>
                      )),
                    ],
              )}
            </tbody>
          </table>

          <div className="w-[230px] shrink-0 space-y-3">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-100">
                  <th className={`${cell} text-left`}>SUMMARY</th>
                  <th className={cell}>M</th>
                  <th className={cell}>F</th>
                  <th className={cell}>T</th>
                </tr>
              </thead>
              <tbody>
                {ACTIONS.map((a) => (
                  <tr key={a}>
                    <td className={cell}>{a.toUpperCase()}</td>
                    {(["M", "F", "T"] as const).map((sx) => (
                      <td key={sx} className={`${cell} text-center`}>{count(sx, (r) => r.action === a)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-100">
                  <th className={`${cell} text-left`}>LEVEL OF PROFICIENCY</th>
                  <th className={cell}>M</th>
                  <th className={cell}>F</th>
                  <th className={cell}>T</th>
                </tr>
              </thead>
              <tbody>
                {LEVELS.map((lv) => (
                  <tr key={lv.label}>
                    <td className={cell}>{lv.label}</td>
                    {(["M", "F", "T"] as const).map((sx) => (
                      <td key={sx} className={`${cell} text-center`}>{count(sx, (r) => r.ga !== null && lv.test(r.ga))}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pt-4">
              <p>Prepared by:</p>
              <div className="mt-5 border-b border-slate-600 text-center font-bold">{y.adviser}</div>
              <p className="text-center">Class Adviser</p>
              <p className="mt-4">Certified correct &amp; submitted:</p>
              <Signatory name={head.name} title={head.title} />
            </div>
          </div>
        </div>
        <p className="mt-3 text-[8px] text-slate-500">
          Promoted: passed all learning areas. Summer Remedial Class: did not pass 1–2 learning areas. Retained: did not pass
          more than 2. * General average from the learning areas with final grades in Momo only. Made in Momo Smart.
        </p>
      </div>
    </div>
  );
}
