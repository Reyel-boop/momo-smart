import Link from "next/link";
import { type Metadata } from "next";

import { DownloadIcon, StarIcon } from "~/app/_components/icons";
import { api } from "~/trpc/server";
import { PageHeader, SectionTabs } from "~/app/_components/page-header";
import { learningAreaOf, subjectLabel } from "~/server/lib/deped";
import {
  Avatar,
  Card,
  CardHeader,
  EmptyState,
  Pill,
} from "~/app/_components/ui";

import { ClassRecordPanel } from "~/app/teacher/grades/class-record/panel";
import { StarGoal } from "./star-goal";

export const metadata: Metadata = { title: "Grades · Momo Smart" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ section?: string; term?: string; part?: string }>;

/** Cell styling by submission state, so gaps are visible at a glance. */
function Cell({
  cell,
  pointsPossible,
}: {
  cell:
    | {
        status: string;
        timeliness: string | null;
        score: number | null;
        letter: string | null;
        released: boolean;
      }
    | undefined;
  pointsPossible: number;
}) {
  if (!cell) {
    return <span className="text-muted text-xs">—</span>;
  }
  if (cell.status === "MISSING") {
    return <Pill tone="rose">Missing</Pill>;
  }
  if (cell.status === "EXCUSED") {
    return <Pill tone="slate">Excused</Pill>;
  }
  if (cell.score === null || !cell.released) {
    return <Pill tone="amber">Ungraded</Pill>;
  }

  const percent =
    pointsPossible > 0 ? Math.round((cell.score / pointsPossible) * 100) : 0;
  const tone =
    percent >= 90
      ? "text-emerald-600"
      : percent >= 80
        ? "text-brand"
        : percent >= 70
          ? "text-amber-600"
          : "text-rose-600";

  return (
    <span className="whitespace-nowrap">
      <span className={`text-sm font-bold ${tone}`}>{cell.score}</span>
      <span className="text-muted text-xs"> / {pointsPossible}</span>
      {cell.timeliness === "LATE" && (
        <span className="ml-1 text-[10px] font-bold text-rose-500">LATE</span>
      )}
    </span>
  );
}

export default async function GradesPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const {
    section: sectionParam,
    term: termParam,
    part: partParam,
  } = await searchParams;
  const sections = await api.course.mySections();

  if (sections.length === 0) {
    return (
      <div className="grade-clean mx-auto max-w-[1400px] space-y-6">
        <PageHeader title="Grades" />
        <Card>
          <EmptyState>No sections are assigned to you this term.</EmptyState>
        </Card>
      </div>
    );
  }

  // The gradebook is one section at a time; default to the earliest period.
  const active = sections.find((s) => s.id === sectionParam) ?? sections[0]!;
  const isTle = learningAreaOf({ code: active.course.code }) === "TLE";
  const [gradebook, tle] = await Promise.all([
    api.grading.gradebook({ sectionId: active.id }),
    isTle ? api.grading.tleGrades({ sectionId: active.id }) : null,
  ]);

  const activeSubject = subjectLabel({
    code: active.course.code,
    name: active.course.name,
  });

  const graded = gradebook.rows.filter((row) => row.currentPercent !== null);
  const average =
    graded.length > 0
      ? Math.round(
          (graded.reduce((sum, row) => sum + (row.currentPercent ?? 0), 0) /
            graded.length) *
            10,
        ) / 10
      : null;

  return (
    <div className="grade-clean mx-auto max-w-[1400px] space-y-6">
      <PageHeader
        title="Grades"
        subtitle={`${activeSubject} — ${active.code} (${active.course.name}) • ${gradebook.rows.length} students • ${gradebook.assignments.length} published assignments${average !== null ? ` • class average ${average}%` : ""}.`}
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/teacher/grades/export?section=${active.id}`}
              prefetch={false}
              className="border-line bg-surface text-ink hover:bg-canvas inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition"
            >
              <DownloadIcon className="size-4" />
              Export CSV
            </Link>
          </div>
        }
      />

      <SectionTabs
        sections={sections.map((s) => ({
          id: s.id,
          label: s.code,
          group: subjectLabel({ code: s.course.code, name: s.course.name }),
        }))}
        activeId={active.id}
        basePath="/teacher/grades"
      />

      {tle && (
        <TleGradeCard
          sectionId={active.id}
          tle={tle}
          students={gradebook.rows.map((r) => r.student)}
        />
      )}

      <ClassRecordPanel
        sectionId={active.id}
        term={termParam === "0" ? 0 : Number(termParam) || 1}
        part={partParam}
        termHref={(t, part) =>
          `?section=${active.id}&term=${t}${part ? `&part=${part}` : ""}`
        }
      />

      <Card>
        <CardHeader
          icon={<StarIcon className="size-[18px]" />}
          title={tle ? "Assignments" : "Gradebook"}
          subtitle="Released scores only. Tap a student's name to open their report card."
        />

        {gradebook.assignments.length === 0 && (
          <p className="text-muted px-5 pt-3 text-xs">
            No published assignments in this section yet.
          </p>
        )}
        {gradebook.rows.length === 0 ? (
          <EmptyState>No students in this section yet.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-canvas text-muted text-[11px] font-bold tracking-wider uppercase">
                  <th className="bg-canvas sticky left-0 z-10 px-5 py-3">
                    Student
                  </th>
                  <th className="px-4 py-3 whitespace-nowrap">Running grade</th>
                  {gradebook.assignments.map((assignment) => (
                    <th
                      key={assignment.id}
                      className="px-4 py-3 align-bottom whitespace-nowrap"
                    >
                      <span className="text-ink block max-w-[140px] truncate text-xs font-bold normal-case">
                        {assignment.title}
                      </span>
                      <span className="text-muted text-[10px] font-semibold">
                        {assignment.pointsPossible} pts
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {[
                  { label: "MALE", sex: (x: string | null) => x === "M" },
                  { label: "FEMALE", sex: (x: string | null) => x === "F" },
                  {
                    label: "SEX NOT SET",
                    sex: (x: string | null) => x !== "M" && x !== "F",
                  },
                ].flatMap((g) => {
                  const rows = gradebook.rows.filter((r) =>
                    g.sex(r.student.sex),
                  );
                  if (rows.length === 0) return [];
                  return [
                    <tr key={g.label} className="bg-slate-100">
                      <td
                        colSpan={2 + gradebook.assignments.length}
                        className="px-5 py-1.5 text-xs font-extrabold tracking-wider text-slate-700"
                      >
                        {g.label} ({rows.length})
                      </td>
                    </tr>,
                    ...rows.map((row) => (
                      <tr
                        key={row.enrollmentId}
                        className="hover:bg-canvas/60 transition"
                      >
                        <th
                          scope="row"
                          className="bg-surface sticky left-0 z-10 px-5 py-3 text-left font-normal"
                        >
                          <div className="flex items-center gap-3">
                            <Avatar name={row.student.name} size="sm" />
                            <div className="min-w-0">
                              <Link
                                href={`/teacher/grades/student/${row.student.id}?section=${active.id}`}
                                className="text-ink hover:text-brand block truncate text-sm font-bold hover:underline"
                              >
                                {row.student.name}
                              </Link>
                              <p className="text-muted text-xs whitespace-nowrap">
                                #{row.student.studentNumber} ·{" "}
                                <Link
                                  href={`/teacher/grades/student/${row.student.id}?section=${active.id}`}
                                  className="text-brand font-semibold hover:underline"
                                >
                                  Report card
                                </Link>{" "}
                                ·{" "}
                                <Link
                                  href={`/teacher/students/${row.student.id}/record`}
                                  className="text-brand font-semibold hover:underline"
                                >
                                  Record
                                </Link>
                              </p>
                            </div>
                          </div>
                        </th>
                        <td className="px-4 py-3">
                          {row.currentPercent === null ? (
                            <span className="text-muted text-xs">—</span>
                          ) : (
                            <span className="flex items-baseline gap-1.5 whitespace-nowrap">
                              <span className="text-ink text-sm font-extrabold">
                                {row.currentPercent}%
                              </span>
                              <Pill tone="slate">{row.currentLetter}</Pill>
                            </span>
                          )}
                        </td>
                        {gradebook.assignments.map((assignment) => (
                          <td key={assignment.id} className="px-4 py-3">
                            <Cell
                              cell={row.cells[assignment.id]}
                              pointsPossible={assignment.pointsPossible}
                            />
                          </td>
                        ))}
                      </tr>
                    )),
                  ];
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

type TleData = Awaited<ReturnType<typeof api.grading.tleGrades>>;

const tone = (grade: number | null) =>
  grade === null
    ? "text-muted"
    : grade >= 90
      ? "text-emerald-600"
      : grade >= 80
        ? "text-brand"
        : grade >= 75
          ? "text-amber-600"
          : "text-rose-600";

/**
 * The class's TLE grade per student: Written Works 20% (Unit Questions +
 * Reviewer), Performance Tasks 60% (game stars), Exams 20%
 * (the Exam). Work not done counts as 0.
 */
function TleGradeCard({
  sectionId,
  tle,
  students,
}: {
  sectionId: string;
  tle: TleData;
  students: Array<{
    id: string;
    name: string | null;
    studentNumber: string;
    sex: string | null;
  }>;
}) {
  const th = "px-3 py-3 whitespace-nowrap";
  const td = "px-3 py-3 whitespace-nowrap text-sm";
  const sub = "text-muted block text-[11px]";
  return (
    <Card>
      <CardHeader
        icon={<StarIcon className="size-[18px]" />}
        title="TLE Grade"
        subtitle={`Written Works 20% (Unit Questions${tle.hasExam ? " + Reviewer" : ""}) · Performance Tasks 60% (stars in ${tle.games.join(", ")}) · Exams 20% (${tle.hasExam ? "Exam" : "none yet"}), plus your class record below. Work not done counts as 0.`}
      />
      <div className="border-line flex flex-wrap items-center justify-between gap-3 border-b px-5 pb-4">
        <StarGoal sectionId={sectionId} goal={tle.goal} />
        <p className="text-muted text-xs">
          {tle.hasExam ? "The Exam counts once you open it. " : ""}Grades use
          DepEd Order No. 015, s. 2026 (70% = 75).
        </p>
      </div>
      {students.length === 0 ? (
        <EmptyState>No students in this section yet.</EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-canvas text-muted text-[11px] font-bold tracking-wider uppercase">
                <th className={`bg-canvas sticky left-0 z-10 ${th} pl-5`}>
                  Student
                </th>
                <th className={th}>Written Works 20%</th>
                <th className={th}>Performance Tasks 60%</th>
                <th className={th}>Exams 20%</th>
                <th className={th}>Initial</th>
                <th className={th}>TLE Grade</th>
              </tr>
            </thead>
            <tbody className="divide-line divide-y">
              {[
                { label: "MALE", has: (x: string | null) => x === "M" },
                { label: "FEMALE", has: (x: string | null) => x === "F" },
                {
                  label: "SEX NOT SET",
                  has: (x: string | null) => x !== "M" && x !== "F",
                },
              ].flatMap((g) => {
                const list = students.filter(
                  (s) => g.has(s.sex) && tle.rows[s.id],
                );
                if (list.length === 0) return [];
                return [
                  <tr key={g.label} className="bg-slate-100">
                    <td
                      colSpan={6}
                      className="px-5 py-1.5 text-xs font-extrabold tracking-wider text-slate-700"
                    >
                      {g.label} ({list.length})
                    </td>
                  </tr>,
                  ...list.map((s) => {
                    const r = tle.rows[s.id]!;
                    return (
                      <tr key={s.id} className="hover:bg-canvas/60 transition">
                        <th
                          scope="row"
                          className="bg-surface sticky left-0 z-10 py-3 pr-3 pl-5 text-left font-normal"
                        >
                          <Link
                            href={`/teacher/grades/student/${s.id}?section=${sectionId}`}
                            className="text-ink hover:text-brand block max-w-[200px] truncate text-sm font-bold hover:underline"
                          >
                            {s.name}
                          </Link>
                          <span className="text-muted text-xs">
                            #{s.studentNumber}
                          </span>
                        </th>
                        <td className={td}>
                          <span className="text-ink font-bold">
                            {r.ww ? `${r.ww.percent}%` : "—"}
                          </span>
                          <span className={sub}>
                            Unit Q {r.unitQuestions.done}/
                            {r.unitQuestions.total} sets ·{" "}
                            {r.unitQuestions.score}/{r.unitQuestions.possible}
                          </span>
                          {r.reviewer && (
                            <span className={sub}>
                              Reviewer{" "}
                              {r.reviewer.taken
                                ? `${r.reviewer.score}/${r.reviewer.possible}`
                                : "not taken"}
                            </span>
                          )}
                        </td>
                        <td className={td}>
                          <span className="text-ink font-bold">
                            {r.pt.percent}%
                          </span>
                          <span className={sub}>
                            {r.pt.stars} / {r.pt.possible} stars
                          </span>
                        </td>
                        <td className={td}>
                          {r.qa ? (
                            <>
                              <span className="text-ink font-bold">
                                {r.qa.percent}%
                              </span>
                              <span className={sub}>
                                Exam{" "}
                                {r.qa.taken
                                  ? `${r.qa.score}/${r.qa.possible}`
                                  : "not taken"}
                              </span>
                            </>
                          ) : (
                            <span className="text-muted text-xs">
                              {!tle.hasExam
                                ? "—"
                                : r.examInProgress
                                  ? "Taking the Exam (not submitted)"
                                  : "Exam not open yet"}
                            </span>
                          )}
                        </td>
                        <td className={td}>
                          {r.initial === null ? "—" : `${r.initial}%`}
                        </td>
                        <td className={td}>
                          <span
                            className={`text-base font-extrabold ${tone(r.grade)}`}
                          >
                            {r.grade ?? "—"}
                          </span>
                          {r.descriptor && (
                            <span className={sub}>{r.descriptor}</span>
                          )}
                        </td>
                      </tr>
                    );
                  }),
                ];
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
