import { buildEcr } from "~/server/lib/ecr";
import { gradeOfCourse, type LearningArea } from "~/server/lib/deped";
import { api } from "~/trpc/server";
import { withoutPlaceholders } from "~/server/lib/class-record";

/** DepEd's E-Class Record template for each learning area (public/ecr). */
const TEMPLATE: Record<LearningArea, string> = {
  FIL: "GRADE-7-10_FILIPINO.xlsx",
  ENG: "GRADE-7-10_ENGLISH.xlsx",
  MATH: "GRADE-7-10_MATHEMATICS.xlsx",
  SCI: "GRADE-7-10_SCIENCE.xlsx",
  AP: "GRADE-7-10_ARALING-PANLIPUNAN.xlsx",
  ESP: "GRADE-7-10_EDUKASYON-SA-PAGPAPAKATAO.xlsx",
  TLE: "GRADE-7-10_TLE.xlsx",
  MAPEH: "GRADE-7-10_MAPEH-1ST-QUARTER.xlsx",
};
const MAPEH_Q = ["1ST", "2ND", "3RD", "4TH"];

/**
 * Downloads the class's DepEd E-Class Record filled from Momo:
 * ?section=<id>[&blank=1][&quarter=1..4 for MAPEH]. Grade 11–12 classes get
 * the SHS E-Class Record (one semester: terms 1 and 2 in its 1ST and 2ND sheets).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const sectionId = url.searchParams.get("section");
  const blank = url.searchParams.get("blank") === "1";
  const quarter = Math.min(
    4,
    Math.max(1, Number(url.searchParams.get("quarter")) || 1),
  );
  if (!sectionId) return new Response("Missing section.", { status: 400 });

  let first;
  try {
    first = withoutPlaceholders(
      await api.grading.classRecord({ sectionId, term: 1 }),
    );
  } catch {
    return new Response("You can't download this class record.", {
      status: 403,
    });
  }
  const grade = gradeOfCourse(first.course);
  const shs = grade !== null && grade >= 11;
  const area = first.area ?? "TLE";
  const isMapeh = !shs && area === "MAPEH";
  const file = shs
    ? "SHS-E-CLASS-RECORD.xlsx"
    : isMapeh
      ? `GRADE-7-10_MAPEH-${MAPEH_Q[quarter - 1]}-QUARTER.xlsx`
      : TEMPLATE[area];
  const res = await fetch(new URL(`/ecr/${file}`, url.origin));
  if (!res.ok) return new Response("Template not found.", { status: 500 });

  // SHS: the semester's 1ST and 2ND sheets get terms 1 and 2.
  const terms =
    blank || isMapeh
      ? [null, null, null]
      : first.singleTerm
        ? [first, null, null]
        : shs
          ? [
              first,
              withoutPlaceholders(
                await api.grading.classRecord({ sectionId, term: 2 }),
              ),
              null,
            ]
          : [
              first,
              withoutPlaceholders(
                await api.grading.classRecord({ sectionId, term: 2 }),
              ),
              withoutPlaceholders(
                await api.grading.classRecord({ sectionId, term: 3 }),
              ),
            ];

  const { file: out } = await buildEcr({
    template: await res.arrayBuffer(),
    header: {
      region: first.school.region ?? "",
      division: first.school.division ?? "",
      school: first.school.name,
      schoolId: first.school.depedId ?? "",
      schoolYear: first.schoolYear,
      gradeSection: `${grade !== null ? `Grade ${grade} – ` : ""}${first.section}`,
      teacher: first.teacher,
      subject: first.course,
    },
    learners: first.learners.map((l) => ({
      id: l.id,
      name: first.formalNames[l.id] ?? l.name,
      sex: l.sex,
    })),
    terms,
    weights: first.weights,
    singleTerm: first.singleTerm,
    namesOnly: isMapeh,
    layout: shs ? "shs" : "jhs",
    gradeLevel: grade,
  });
  const name =
    `E-Class-Record-${first.section}-${first.course}${blank ? "-blank" : ""}`
      .replace(/[^A-Za-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  return new Response(new Uint8Array(out), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
