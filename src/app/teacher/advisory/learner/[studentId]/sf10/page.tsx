import { type Metadata } from "next";
import Link from "next/link";

import { PrintButton } from "~/app/teacher/grades/student/[studentId]/print-button";
import { nameParts, recordName } from "~/lib/learner-info";
import { SchoolInfoBox } from "~/app/_components/school-info-box";
import { Signatory } from "~/app/_components/signatory";
import { Sf1Cell } from "~/app/teacher/advisory/sf1/sf1-cell";
import { api } from "~/trpc/server";

export const metadata: Metadata = { title: "School Form 10 · Momo Smart" };
export const dynamic = "force-dynamic";

const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #sf10, #sf10 * { visibility: visible !important; }
  #sf10 { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; border: 0 !important; padding: 0 !important; }
  @page { size: legal portrait; margin: 10mm; }
}`;

function Field({
  label,
  value,
  wide,
  children,
}: {
  label: string;
  value?: string | number | null;
  wide?: boolean;
  /** A box to type in, in place of a fixed value. */
  children?: React.ReactNode;
}) {
  return (
    <p className={`flex items-end gap-1 ${wide ? "col-span-2" : ""}`}>
      <span className="whitespace-nowrap">{label}:</span>
      <span className="inline-block min-w-[80px] flex-1 border-b border-slate-500 px-1 font-bold">
        {children ?? value ?? ""}
      </span>
    </p>
  );
}

/** School Form 10 (SF10-JHS): Learner's Permanent Academic Record. */
export default async function Sf10Page({
  params,
}: {
  params: Promise<{ studentId: string }>;
}) {
  const { studentId } = await params;
  const [r, head] = await Promise.all([
    api.advisory.sf10({ studentId }),
    api.advisory.signatory(),
  ]);
  const i = r.learner.info;
  const n = nameParts(i, r.learner.name);
  const card = r.card;
  const cell = "border border-slate-500 px-2 py-1";
  const rows = card?.rows ?? [];

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />
      <div className="flex items-center justify-between gap-3 print:hidden">
        <Link
          href={`/teacher/advisory/learner/${studentId}`}
          className="text-brand text-sm font-semibold hover:underline"
        >
          ← {recordName(i, r.learner.name).name}
        </Link>
        <PrintButton />
      </div>
      {!i.birthDate && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 print:hidden">
          Some details are empty. Click a box in the form to type it; it saves
          by itself.
        </p>
      )}

      <div
        id="sf10"
        className="form-navy space-y-4 bg-white p-6 text-[10px] text-slate-900 shadow-sm"
      >
        <div className="text-center">
          <p className="text-[9px]">
            Republic of the Philippines · Department of Education
          </p>
          <p className="text-sm font-black">
            Learner Permanent Record for Junior High School (SF10-JHS)
          </p>
          <p className="text-[8.5px] italic">(Formerly Form 137)</p>
        </div>

        <section>
          <p className="bg-slate-200 px-2 py-0.5 text-center font-black">
            LEARNER&apos;S INFORMATION
          </p>
          <div className="mt-2 grid grid-cols-4 gap-x-3 gap-y-1.5">
            <Field label="LAST NAME">
              <Sf1Cell
                studentId={studentId}
                field="lastName"
                value={n.last}
                className="uppercase"
              />
            </Field>
            <Field label="FIRST NAME">
              <Sf1Cell
                studentId={studentId}
                field="firstName"
                value={n.first}
                className="uppercase"
              />
            </Field>
            <Field label="NAME EXT.">
              <Sf1Cell
                studentId={studentId}
                field="extName"
                value={n.ext}
                className="uppercase"
              />
            </Field>
            <Field label="MIDDLE NAME">
              <Sf1Cell
                studentId={studentId}
                field="middleName"
                value={n.middle}
                className="uppercase"
              />
            </Field>
            <Field
              label="Learner Reference Number (LRN)"
              value={r.learner.lrn}
              wide
            />
            <Field label="Birthdate (mm/dd/yyyy)">
              <Sf1Cell
                studentId={studentId}
                field="birthDate"
                value={i.birthDate ?? ""}
                date
              />
            </Field>
            <Field
              label="Sex"
              value={
                r.learner.sex === "M"
                  ? "Male"
                  : r.learner.sex === "F"
                    ? "Female"
                    : ""
              }
            />
          </div>
        </section>

        <section>
          <p className="bg-slate-200 px-2 py-0.5 text-center font-black">
            ELIGIBILITY FOR JHS ENROLMENT
          </p>
          <div className="mt-2 grid grid-cols-4 gap-x-3 gap-y-1.5">
            <p className="col-span-2">
              <span className="mr-1 inline-block size-3 border border-slate-600 text-center leading-[10px]">
                {i.elemSchool ? "✓" : ""}
              </span>
              Elementary School Completer
            </p>
            <Field label="General Average">
              <Sf1Cell
                studentId={studentId}
                field="elemGenAverage"
                value={i.elemGenAverage ?? ""}
              />
            </Field>
            <Field label="Date of completion">
              <Sf1Cell
                studentId={studentId}
                field="elemCompleted"
                value={i.elemCompleted ?? ""}
                date
              />
            </Field>
            <Field label="Name of Elementary School" wide>
              <Sf1Cell
                studentId={studentId}
                field="elemSchool"
                value={i.elemSchool ?? ""}
              />
            </Field>
            <Field label="School ID">
              <Sf1Cell
                studentId={studentId}
                field="elemSchoolId"
                value={i.elemSchoolId ?? ""}
              />
            </Field>
            <Field label="Address of School">
              <Sf1Cell
                studentId={studentId}
                field="elemSchoolAddress"
                value={i.elemSchoolAddress ?? ""}
              />
            </Field>
          </div>
        </section>

        <section>
          <p className="bg-slate-200 px-2 py-0.5 text-center font-black">
            SCHOLASTIC RECORD
          </p>
          <div className="mt-2 grid grid-cols-4 gap-x-3 gap-y-1.5">
            <Field label="School" value={r.school?.name} wide />
            <Field label="School ID">
              <SchoolInfoBox
                field="depedId"
                label="School ID"
                value={r.school?.depedId ?? ""}
                className="text-left"
              />
            </Field>
            <Field label="District">
              <SchoolInfoBox
                field="district"
                label="District"
                value={r.school?.district ?? ""}
                className="text-left"
              />
            </Field>
            <Field label="Division">
              <SchoolInfoBox
                field="division"
                label="Division"
                value={r.school?.division ?? ""}
                className="text-left"
              />
            </Field>
            <Field label="Region">
              <SchoolInfoBox
                field="region"
                label="Region"
                value={r.school?.region ?? ""}
                className="text-left"
              />
            </Field>
            <Field label="Classified as Grade" value={r.room.gradeLevel} />
            <Field label="Section" value={r.room.name} />
            <Field label="School Year" value={card?.schoolYear} />
            <Field label="Name of Adviser" value={r.adviser} wide />
          </div>
          <table className="mt-3 w-full border-collapse">
            <thead className="bg-slate-100 text-center font-bold">
              <tr>
                <th className={`${cell} text-left`} rowSpan={2}>
                  LEARNING AREAS
                </th>
                <th className={cell} colSpan={3}>
                  Term Rating
                </th>
                <th className={cell} rowSpan={2}>
                  FINAL RATING
                </th>
                <th className={cell} rowSpan={2}>
                  REMARKS
                </th>
              </tr>
              <tr>
                <th className={cell}>1</th>
                <th className={cell}>2</th>
                <th className={cell}>3</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.key}>
                  <td className={cell}>{x.name}</td>
                  {x.singleTerm ? (
                    <td className={`${cell} text-center`} colSpan={3}>
                      {x.terms[0] ?? ""}
                    </td>
                  ) : (
                    x.terms.map((g, k) => (
                      <td key={k} className={`${cell} text-center`}>
                        {g ?? ""}
                      </td>
                    ))
                  )}
                  <td className={`${cell} text-center font-bold`}>
                    {x.final ?? ""}
                  </td>
                  <td className={`${cell} text-center`}>{x.remarks ?? ""}</td>
                </tr>
              ))}
              <tr className="font-bold">
                <td className={`${cell} text-right`} colSpan={4}>
                  General Average
                </td>
                <td className={`${cell} text-center`}>
                  {card?.generalAverage ?? ""}
                </td>
                <td className={`${cell} text-center`}>
                  {card?.generalAverage == null
                    ? ""
                    : card.generalAverage >= 75
                      ? "Passed"
                      : "Failed"}
                </td>
              </tr>
            </tbody>
          </table>
          <table className="mt-2 w-full border-collapse">
            <thead className="bg-slate-100 text-center font-bold">
              <tr>
                <th className={cell} colSpan={5}>
                  Remedial Classes — Conducted from (mm/dd/yyyy) ______ to
                  (mm/dd/yyyy) ______
                </th>
              </tr>
              <tr>
                <th className={cell}>Learning Areas</th>
                <th className={cell}>Final Rating</th>
                <th className={cell}>Remedial Class Mark</th>
                <th className={cell}>Recomputed Final Grade</th>
                <th className={cell}>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {[0, 1].map((k) => (
                <tr key={k}>
                  {[0, 1, 2, 3, 4].map((c) => (
                    <td key={c} className={`${cell} h-5`} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="pt-2">
          <p className="bg-slate-200 px-2 py-0.5 text-center font-black">
            CERTIFICATION
          </p>
          <p className="mt-2">
            I CERTIFY that this is a true record of <b>{r.learner.name}</b> with
            LRN <b>{r.learner.lrn}</b> and that he/she is eligible for admission
            to Grade ______.
          </p>
          <div className="mt-8 grid grid-cols-3 gap-8 text-center">
            <div>
              <div className="border-b border-slate-600" />
              <p>Date</p>
            </div>
            <div>
              <Signatory name={head.name} title={head.title} />
              <p>Name of Principal/School Head over Printed Name</p>
            </div>
            <div>
              <div className="border-b border-slate-600 pt-6" />
              <p>(Affix School Seal here)</p>
            </div>
          </div>
        </section>
        <p className="text-[7.5px] text-slate-500">
          This school year&apos;s record from Momo Smart (grades per DO 015, s.
          2026). Earlier school years come from the learner&apos;s previous
          SF10.
        </p>
      </div>
    </div>
  );
}
