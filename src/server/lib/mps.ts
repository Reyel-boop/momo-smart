import type { classRecord } from "~/server/lib/class-record";

type Record = Awaited<ReturnType<typeof classRecord>>;

/** DepEd mastery level for an MPS (DepEd Memo 160, s. 2012). */
export function masteryLevel(mps: number) {
  if (mps >= 96) return "Mastered";
  if (mps >= 86) return "Closely Approximating Mastery";
  if (mps >= 66) return "Moving Towards Mastery";
  if (mps >= 35) return "Average Mastery";
  if (mps >= 16) return "Low Mastery";
  if (mps >= 5) return "Very Low Mastery";
  return "Absolutely No Mastery";
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * MPS of a term's Term Exam, the DepEd way: Male, Female and Total rows with
 * learners, test takers, total score, number of items, mean and MPS.
 * Null when the term has no exam with a perfect score yet.
 */
export function termExamMps(r: Record) {
  const exams = r.columns.QA.filter((c) => !c.placeholder && c.possible > 0);
  const exam =
    exams.find((c) => /^(term |termly )?exam$/i.test(c.title)) ??
    exams[exams.length - 1];
  if (!exam) return null;
  const row = (label: string, list: Record["learners"]) => {
    const scores = list
      .map((l) => l.cells[exam.id])
      .filter((v): v is number => typeof v === "number");
    const total = scores.reduce((a, b) => a + b, 0);
    const mean = scores.length ? total / scores.length : null;
    const mps = mean === null ? null : r2((mean / exam.possible) * 100);
    return {
      label,
      learners: list.length,
      takers: scores.length,
      total: r2(total),
      items: exam.possible,
      mean: mean === null ? null : r2(mean),
      mps,
      level: mps === null ? null : masteryLevel(mps),
    };
  };
  return {
    term: r.term,
    exam: exam.title,
    rows: [
      row(
        "Male",
        r.learners.filter((l) => l.sex === "M"),
      ),
      row(
        "Female",
        r.learners.filter((l) => l.sex === "F"),
      ),
      row("Total", r.learners),
    ],
  };
}
