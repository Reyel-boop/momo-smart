import { type Metadata } from "next";
import Link from "next/link";

import { PrintButton } from "~/app/teacher/grades/student/[studentId]/print-button";
import { SchoolInfoBox } from "~/app/_components/school-info-box";
import { Signatory } from "~/app/_components/signatory";
import { api } from "~/trpc/server";

export const metadata: Metadata = { title: "Honors · Momo Smart" };
export const dynamic = "force-dynamic";

const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #honors, #honors * { visibility: visible !important; }
  #honors { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; border: 0 !important; }
  @page { margin: 14mm; }
}`;

/** Academic Excellence Award and Excellence in a Learning Area (DO 015, s. 2026). */
export default async function HonorsPage() {
  const [y, head] = await Promise.all([
    api.advisory.yearEnd(),
    api.advisory.signatory(),
  ]);
  const partial = y.rows.some((r) => r.counted < r.totalSubjects);
  const cell = "border border-slate-400 px-3 py-1.5";

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link href="/teacher/advisory" className="text-brand text-sm font-semibold hover:underline">
          ← Advisory
        </Link>
        <PrintButton />
      </div>
      {partial && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 print:hidden">
          Some learners don&apos;t have a final grade in every learning area in Momo yet, so their general average uses
          only the subjects with grades. Check those before awarding.
        </p>
      )}
      <div id="honors" className="form-navy border-line bg-white space-y-6 rounded-2xl border p-8 text-slate-900 shadow-sm">
        <div className="text-center">
          <p className="text-sm font-bold">{y.school?.name}</p>
          <p className="mx-auto flex max-w-xs items-center justify-center gap-1 text-xs">
            School ID:
            <SchoolInfoBox field="depedId" label="School ID" value={y.school?.depedId ?? ""} className="w-28" />
          </p>
          <h1 className="mt-3 text-xl font-black">LIST OF AWARDEES</h1>
          <p className="text-sm">
            Grade {y.room.gradeLevel} – {y.room.name}
          </p>
          <p className="text-xs italic">Pursuant to DepEd Order No. 015, s. 2026 (Awards and Recognition)</p>
        </div>

        <section>
          <h2 className="font-extrabold">Academic Excellence Award</h2>
          <p className="text-xs text-slate-600">
            General average of 90 or higher with no final grade below 80. Listed alphabetically. Awardees must have no
            derogatory records or disciplinary cases within the school year.
          </p>
          {y.excellence.length === 0 ? (
            <p className="mt-2 text-sm">No learner qualifies yet.</p>
          ) : (
            <table className="mt-2 w-full border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100">
                  <th className={cell}>No.</th>
                  <th className={`${cell} text-left`}>Name of Learner</th>
                  <th className={cell}>LRN</th>
                  <th className={cell}>General Average</th>
                </tr>
              </thead>
              <tbody>
                {y.excellence.map((r, i) => (
                  <tr key={r.id}>
                    <td className={`${cell} text-center`}>{i + 1}</td>
                    <td className={cell}>{r.name}</td>
                    <td className={`${cell} text-center`}>{r.lrn}</td>
                    <td className={`${cell} text-center font-bold`}>{r.ga}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section>
          <h2 className="font-extrabold">Excellence in a Specific Learning Area</h2>
          <p className="text-xs text-slate-600">
            Final grade of 90 or higher and the highest final grade in the learning area. Ties are all recognized. (Here:
            highest in this section; compare with the other sections of the grade level.)
          </p>
          {y.areaAwards.length === 0 ? (
            <p className="mt-2 text-sm">No learner qualifies yet.</p>
          ) : (
            <table className="mt-2 w-full border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100">
                  <th className={`${cell} text-left`}>Learning Area</th>
                  <th className={`${cell} text-left`}>Awardee(s)</th>
                  <th className={cell}>Final Grade</th>
                </tr>
              </thead>
              <tbody>
                {y.areaAwards.map((a) => (
                  <tr key={a.name}>
                    <td className={cell}>{a.name}</td>
                    <td className={cell}>{a.names.join("; ")}</td>
                    <td className={`${cell} text-center font-bold`}>{a.top}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <div className="grid grid-cols-2 gap-12 pt-8 text-xs">
          <div>
            <div className="border-b border-slate-600 text-center font-bold">{y.adviser}</div>
            <p className="text-center">Class Adviser</p>
          </div>
          <div>
            <Signatory name={head.name} title={head.title} />
            <p className="text-center">School Head</p>
          </div>
        </div>
      </div>
    </div>
  );
}
