import { type Metadata } from "next";
import Link from "next/link";

import { ageOn } from "~/lib/learner-info";
import { PrintButton } from "~/app/teacher/grades/student/[studentId]/print-button";
import { Signatory } from "~/app/_components/signatory";
import { Sf1Upload } from "~/app/_components/sf1-upload";
import { Sf1Cell } from "./sf1-cell";
import { api } from "~/trpc/server";

export const metadata: Metadata = { title: "School Form 1 · Momo Smart" };
export const dynamic = "force-dynamic";
// Uploading School Form 1 hashes a password per new student.
export const maxDuration = 60;

const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #sf1, #sf1 * { visibility: visible !important; }
  #sf1 { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; padding: 0 !important; }
  @page { size: legal landscape; margin: 6mm; }
}`;

/** School Form 1 (SF1) School Register of the advisory section. */
export default async function Sf1Page() {
  const [r, head] = await Promise.all([
    api.advisory.sf1(),
    api.advisory.signatory(),
  ]);
  // DepEd: age as of October 31 of the school year's first calendar year.
  const startYear =
    Number(/\d{4}/.exec(r.schoolYear ?? "")?.[0]) || new Date().getFullYear();
  const ageDate = new Date(Date.UTC(startYear, 9, 31));
  const cell = "border border-slate-500 px-1 py-0.5";
  const males = r.learners.filter((l) => l.sex === "M");
  const females = r.learners.filter((l) => l.sex === "F");
  const others = r.learners.filter((l) => l.sex !== "M" && l.sex !== "F");
  const missing = r.learners.filter((l) => !l.info.birthDate).length;

  const row = (l: (typeof r.learners)[number]) => {
    const i = l.info;
    return (
      <tr key={l.id}>
        <td className={`${cell} text-center`}>{l.lrn}</td>
        <td className={`${cell} whitespace-nowrap`}>{l.name}</td>
        <td className={`${cell} text-center`}>{l.sex ?? ""}</td>
        <td className={`${cell} text-center`}>
          <Sf1Cell
            studentId={l.id}
            field="birthDate"
            value={i.birthDate ?? ""}
            date
          />
        </td>
        <td className={`${cell} text-center`}>
          {ageOn(i.birthDate, ageDate) ?? ""}
        </td>
        <td className={cell}>
          <Sf1Cell
            studentId={l.id}
            field="motherTongue"
            value={i.motherTongue ?? ""}
          />
        </td>
        <td className={cell}>
          <Sf1Cell studentId={l.id} field="ipGroup" value={i.ipGroup ?? ""} />
        </td>
        <td className={cell}>
          <Sf1Cell studentId={l.id} field="religion" value={i.religion ?? ""} />
        </td>
        <td className={cell}>
          <Sf1Cell
            studentId={l.id}
            field="houseStreet"
            value={i.houseStreet ?? ""}
          />
        </td>
        <td className={cell}>
          <Sf1Cell studentId={l.id} field="barangay" value={i.barangay ?? ""} />
        </td>
        <td className={cell}>
          <Sf1Cell
            studentId={l.id}
            field="municipality"
            value={i.municipality ?? ""}
          />
        </td>
        <td className={cell}>
          <Sf1Cell studentId={l.id} field="province" value={i.province ?? ""} />
        </td>
        <td className={cell}>
          <Sf1Cell
            studentId={l.id}
            field="fatherName"
            value={i.fatherName ?? ""}
          />
        </td>
        <td className={cell}>
          <Sf1Cell
            studentId={l.id}
            field="motherName"
            value={i.motherName ?? ""}
          />
        </td>
        <td className={cell}>
          <Sf1Cell
            studentId={l.id}
            field="guardianName"
            value={i.guardianName ?? ""}
          />
        </td>
        <td className={cell}>
          <Sf1Cell
            studentId={l.id}
            field="guardianRelationship"
            value={i.guardianRelationship ?? ""}
          />
        </td>
        <td className={cell}>
          <Sf1Cell
            studentId={l.id}
            field="contactNumber"
            value={i.contactNumber ?? ""}
          />
        </td>
        <td className={cell}>
          <Sf1Cell
            studentId={l.id}
            field="learningModality"
            value={i.learningModality ?? ""}
          />
        </td>
        <td className={cell}>
          <Sf1Cell studentId={l.id} field="remarks" value={i.remarks ?? ""} />
        </td>
      </tr>
    );
  };
  const total = (label: string, n: number) => (
    <tr className="bg-slate-100 font-bold">
      <td className={cell} />
      <td className={cell}>{label}</td>
      <td className={`${cell} text-center`}>{n}</td>
      <td className={cell} colSpan={16} />
    </tr>
  );

  return (
    <div className="mx-auto max-w-[1600px] space-y-4">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/teacher/advisory"
          className="text-brand text-sm font-semibold hover:underline"
        >
          ← Advisory
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Sf1Upload
            mode="teacher"
            label="Upload SF1"
            buttonClassName="border-line bg-surface text-ink hover:bg-canvas rounded-xl border px-4 py-2.5 text-sm font-semibold transition"
          />
          <PrintButton />
        </div>
      </div>
      <p className="text-muted text-sm print:hidden">
        Click any box in the form to type a learner&apos;s details. It saves by
        itself. Or upload the class&apos;s SF1 from LIS to fill everything at
        once.
      </p>
      {missing > 0 && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 print:hidden">
          {missing} learner(s) have no birth date yet. Type it in the form
          below, or press Upload SF1.
        </p>
      )}
      <div
        id="sf1"
        className="form-navy overflow-x-auto bg-white p-4 text-[8.5px] text-slate-900 shadow-sm"
      >
        <p className="text-center text-sm font-black">
          School Form 1 (SF 1) School Register
        </p>
        <p className="mb-2 text-center text-[8px] italic">
          (This replaces Form 1, Master List &amp; STS Form 2-Family Background
          and Profile)
        </p>
        <div className="mb-2 grid grid-cols-6 gap-x-3 gap-y-1 text-[9.5px]">
          <p>
            School ID: <b>{r.school?.depedId ?? ""}</b>
          </p>
          <p>
            Region: <b>{r.school?.region ?? ""}</b>
          </p>
          <p>
            Division: <b>{r.school?.division ?? ""}</b>
          </p>
          <p>
            District: <b>{r.school?.district ?? ""}</b>
          </p>
          <p className="col-span-2">
            School Name: <b>{r.school?.name}</b>
          </p>
          <p>
            School Year: <b>{r.schoolYear ?? ""}</b>
          </p>
          <p>
            Grade Level: <b>{r.room.gradeLevel}</b>
          </p>
          <p className="col-span-2">
            Section: <b>{r.room.name}</b>
          </p>
        </div>
        <table className="w-full border-collapse">
          <thead className="bg-slate-100 text-center font-bold">
            <tr>
              <th className={cell} rowSpan={2}>
                LRN
              </th>
              <th className={cell} rowSpan={2}>
                NAME (Last Name, First Name, Middle Name)
              </th>
              <th className={cell} rowSpan={2}>
                Sex (M/F)
              </th>
              <th className={cell} rowSpan={2}>
                BIRTH DATE (mm/dd/yyyy)
              </th>
              <th className={cell} rowSpan={2}>
                AGE as of Oct. 31
              </th>
              <th className={cell} rowSpan={2}>
                MOTHER TONGUE
              </th>
              <th className={cell} rowSpan={2}>
                IP (Ethnic Group)
              </th>
              <th className={cell} rowSpan={2}>
                RELIGION
              </th>
              <th className={cell} colSpan={4}>
                ADDRESS
              </th>
              <th className={cell} colSpan={2}>
                PARENTS
              </th>
              <th className={cell} colSpan={2}>
                GUARDIAN (if not Parent)
              </th>
              <th className={cell} rowSpan={2}>
                Contact Number of Parent or Guardian
              </th>
              <th className={cell} rowSpan={2}>
                Learning Modality
              </th>
              <th className={cell} rowSpan={2}>
                REMARKS
              </th>
            </tr>
            <tr>
              <th className={cell}>House #/ Street/ Sitio/ Purok</th>
              <th className={cell}>Barangay</th>
              <th className={cell}>Municipality/ City</th>
              <th className={cell}>Province</th>
              <th className={cell}>Father&apos;s Name</th>
              <th className={cell}>Mother&apos;s Maiden Name</th>
              <th className={cell}>Name</th>
              <th className={cell}>Relationship</th>
            </tr>
          </thead>
          <tbody>
            {males.map(row)}
            {total("◀ TOTAL MALE", males.length)}
            {females.map(row)}
            {total("◀ TOTAL FEMALE", females.length)}
            {others.length > 0 && others.map(row)}
            {others.length > 0 && total("◀ SEX NOT SET", others.length)}
            {total("◀ COMBINED", r.learners.length)}
          </tbody>
        </table>
        <div className="mt-6 grid grid-cols-2 gap-16 text-[9px]">
          <div>
            <p>Prepared by:</p>
            <div className="mt-5 border-b border-slate-600 text-center font-bold">
              {r.adviser}
            </div>
            <p className="text-center">
              (Signature of Adviser over Printed Name)
            </p>
          </div>
          <div>
            <p>Certified correct:</p>
            <Signatory name={head.name} title={head.title} />
            <p className="text-center">
              (Signature of School Head over Printed Name)
            </p>
          </div>
        </div>
        <p className="mt-2 text-[7.5px] text-slate-500">
          Made in Momo Smart. Remarks codes as in LIS (e.g. T/O transferred out,
          T/I transferred in, DRP dropped).
        </p>
      </div>
    </div>
  );
}
