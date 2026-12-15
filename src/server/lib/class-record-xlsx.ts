import type ExcelJS from "exceljs";

import type { classRecord } from "~/server/lib/class-record";
import { descriptor } from "~/server/lib/deped";
import { termExamMps } from "~/server/lib/mps";

type Record = Awaited<ReturnType<typeof classRecord>>;
const COMPS = ["WW", "PT", "QA"] as const;
const NAMES = {
  WW: "WRITTEN WORKS",
  PT: "PERFORMANCE TASKS",
  QA: "EXAMS",
} as const;
const TERM_WORD = ["", "FIRST", "SECOND", "THIRD"];
const NAVY = "FF1E2A5A";

const thin = { style: "thin" as const, color: { argb: "FF64748B" } };
const border = { top: thin, left: thin, bottom: thin, right: thin };

/** ST1 / ST2 / TE for the exam columns, else the item's own title. */
const shortTitle = (title: string) =>
  /^summative test 1$/i.test(title)
    ? "ST1"
    : /^summative test 2$/i.test(title)
      ? "ST2"
      : /^(term |termly )?exam$/i.test(title)
        ? "TE"
        : title;

const round = (n: number | null | undefined) =>
  n === null || n === undefined ? null : Math.round(n * 100) / 100;

/** Mean Percentage Score of one column: class average ÷ perfect score × 100. */
const mps = (
  learners: Record["learners"],
  col: Record["columns"]["QA"][number],
) => {
  const got = learners
    .map((l) => l.cells[col.id])
    .filter((v): v is number => typeof v === "number");
  if (col.placeholder || !(col.possible > 0) || got.length === 0) return null;
  const mean = got.reduce((a, b) => a + b, 0) / got.length;
  return round((mean / col.possible) * 100);
};

/** One term's class record on its own sheet, in the DO 015 template layout. */
export function addSheet(book: ExcelJS.Workbook, r: Record) {
  const tail = (c: (typeof COMPS)[number]) => (c === "QA" ? 2 : 3);
  const width =
    2 + COMPS.reduce((s, c) => s + r.columns[c].length + tail(c), 0) + 3;

  const ws = book.addWorksheet(`Term ${r.term}`, {
    pageSetup: {
      orientation: "landscape",
      paperSize: 5,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
    views: [{ state: "frozen", xSplit: 2, ySplit: 10 }],
  });

  // Title.
  ws.mergeCells(1, 1, 1, width);
  ws.getCell(1, 1).value = `CLASS RECORD - TERM ${r.term}`;
  ws.getCell(1, 1).font = { bold: true, size: 16 };
  ws.getCell(1, 1).alignment = { horizontal: "center" };
  ws.mergeCells(2, 1, 2, width);
  ws.getCell(2, 1).value = "(Pursuant to DepEd Order No. 015, s. 2026)";
  ws.getCell(2, 1).font = { italic: true, size: 9 };
  ws.getCell(2, 1).alignment = { horizontal: "center" };

  // Header boxes: three label/value pairs per row.
  const boxes = [
    [
      ["REGION", r.school.region],
      ["DIVISION", r.school.division],
      ["SCHOOL ID", r.school.depedId],
    ],
    [
      ["SCHOOL NAME", r.school.name],
      ["SCHOOL YEAR", r.schoolYear],
      ["GRADE LEVEL", r.gradeLevel],
    ],
    [
      ["SECTION", r.section],
      ["TEACHER", r.teacher],
      ["SUBJECT", r.course],
    ],
  ] as const;
  const third = Math.floor((width - 2) / 3);
  boxes.forEach((pairs, i) => {
    const row = 3 + i;
    pairs.forEach(([k, v], j) => {
      const labelCol = j === 0 ? 1 : 3 + j * third - 2;
      const from = j === 0 ? 2 : labelCol + 1;
      const to = j === 2 ? width : 3 + (j + 1) * third - 3;
      if (j === 0) {
        ws.getCell(row, 1).value = k;
      } else {
        ws.getCell(row, labelCol).value = k;
      }
      ws.getCell(row, labelCol).font = { bold: true, size: 10 };
      ws.getCell(row, labelCol).alignment = { horizontal: "right" };
      if (to > from) ws.mergeCells(row, from, row, to);
      const cell = ws.getCell(row, from);
      cell.value = v === null || v === undefined ? "" : String(v);
      cell.alignment = { horizontal: "center" };
      cell.font = { size: 10 };
      for (let k2 = from; k2 <= Math.max(from, to); k2++)
        ws.getCell(row, k2).border = border;
    });
  });

  // Header rows 7–10.
  const H = 7;
  ws.mergeCells(H, 1, H + 1, 2);
  ws.getCell(H, 1).value = `${TERM_WORD[r.term] ?? ""} TERM`;
  ws.mergeCells(H + 2, 1, H + 2, 2);
  ws.getCell(H + 2, 1).value = "HIGHEST POSSIBLE SCORE";
  ws.mergeCells(H + 3, 1, H + 3, 2);
  ws.getCell(H + 3, 1).value = "LEARNERS' NAMES";

  let col = 3;
  for (const c of COMPS) {
    const cols = r.columns[c];
    const span = cols.length + tail(c);
    ws.mergeCells(H, col, H, col + span - 1);
    ws.getCell(H, col).value = `${NAMES[c]} (${r.weights[c]}%)`;
    cols.forEach((x, i) => {
      ws.getCell(H + 1, col + i).value =
        c === "QA" ? shortTitle(x.title) : i + 1;
      ws.getCell(H + 2, col + i).value = x.placeholder ? null : x.possible;
    });
    let k = col + cols.length;
    if (c !== "QA") {
      ws.getCell(H + 1, k).value = "Total";
      ws.getCell(H + 2, k).value = cols.reduce((s, x) => s + x.possible, 0);
      k++;
    }
    ws.getCell(H + 1, k).value = "PS";
    ws.getCell(H + 2, k).value = 100;
    ws.getCell(H + 1, k + 1).value = "WS";
    ws.getCell(H + 2, k + 1).value = `${r.weights[c]}%`;
    col += span;
  }
  for (const [i, label] of [
    "Initial Grade",
    "Term Grade",
    "Descriptor",
  ].entries()) {
    ws.mergeCells(H, col + i, H + 2, col + i);
    ws.getCell(H, col + i).value = label;
  }
  for (let row = H; row <= H + 3; row++) {
    for (let k = 1; k <= width; k++) {
      const cell = ws.getCell(row, k);
      cell.font = {
        bold: true,
        size: 9,
        color: row === H + 3 ? { argb: "FFFFFFFF" } : undefined,
      };
      cell.alignment = {
        horizontal: "center",
        vertical: "middle",
        wrapText: true,
      };
      cell.border = border;
      if (row === H + 3)
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: NAVY },
        };
    }
  }

  // Learners: males, then females, then anyone without M/F.
  let rowNo = H + 4;
  let n = 0;
  const groups = [
    ["MALE", r.learners.filter((l) => l.sex === "M")],
    ["FEMALE", r.learners.filter((l) => l.sex === "F")],
    ["SEX NOT SET", r.learners.filter((l) => l.sex !== "M" && l.sex !== "F")],
  ] as const;
  for (const [label, rows] of groups) {
    if (!rows.length) continue;
    ws.mergeCells(rowNo, 1, rowNo, width);
    ws.getCell(rowNo, 1).value = label;
    ws.getCell(rowNo, 1).font = { bold: true };
    ws.getCell(rowNo, 1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE2E8F0" },
    };
    rowNo++;
    for (const l of rows) {
      const values: Array<string | number | null> = [++n, l.name];
      for (const c of COMPS) {
        for (const x of r.columns[c]) values.push(l.cells[x.id] ?? null);
        const t = l.totals[c];
        if (c !== "QA") values.push(t.possible ? t.score : null);
        values.push(round(t.ps), round(t.ws));
      }
      values.push(
        round(l.initial),
        l.grade,
        l.grade === null ? null : descriptor(l.grade),
      );
      const row = ws.getRow(rowNo);
      row.values = values;
      for (let k = 1; k <= width; k++) {
        const cell = row.getCell(k);
        cell.border = border;
        cell.font = { size: 10, bold: k === width - 1 };
        if (k > 2) cell.alignment = { horizontal: "center" };
      }
      if (l.grade !== null && l.grade < 75)
        row.getCell(width - 1).font = {
          size: 10,
          bold: true,
          color: { argb: "FFB91C1C" },
        };
      rowNo++;
    }
  }

  // MPS of each exam (ST1, ST2, TE).
  ws.mergeCells(rowNo, 1, rowNo, 2);
  ws.getCell(rowNo, 1).value = "MEAN PERCENTAGE SCORE (MPS)";
  let k = 3;
  for (const c of COMPS) {
    for (const x of r.columns[c]) {
      if (c === "QA") ws.getCell(rowNo, k).value = mps(r.learners, x);
      k++;
    }
    k += tail(c);
  }
  for (let j = 1; j <= width; j++) {
    const cell = ws.getCell(rowNo, j);
    cell.border = border;
    cell.font = { size: 10, bold: true };
    cell.alignment = { horizontal: j <= 2 ? "right" : "center" };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFFDECC8" },
    };
  }
  rowNo++;

  rowNo += 2;
  ws.getCell(rowNo, 2).value = "Prepared by:";
  ws.getCell(rowNo + 2, 2).value = r.teacher;
  ws.getCell(rowNo + 2, 2).font = { bold: true };
  ws.getCell(rowNo + 2, 2).border = { bottom: thin };
  ws.getCell(rowNo + 3, 2).value = "Subject Teacher";

  ws.getColumn(1).width = 4;
  ws.getColumn(2).width = 30;
  for (let k = 3; k <= width; k++) ws.getColumn(k).width = 7;
  ws.getColumn(width).width = 13;
  ws.getRow(H + 1).height = 28;
}

/** MPS of each term's Term Exam on its own sheet, in the DepEd layout. */
export function addMpsSheet(book: ExcelJS.Workbook, records: Record[]) {
  const first = records[0];
  if (!first) return;
  const ws = book.addWorksheet("MPS", {
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1 },
  });
  const heads = [
    "TERM",
    "SEX",
    "NO. OF LEARNERS",
    "NO. OF TEST TAKERS",
    "TOTAL SCORE",
    "NO. OF ITEMS",
    "MEAN",
    "MPS",
    "MASTERY LEVEL",
  ];
  const W = heads.length;
  const line = (row: number, text: string, bold = false, size = 10) => {
    ws.mergeCells(row, 1, row, W);
    const c = ws.getCell(row, 1);
    c.value = text;
    c.font = { bold, size };
    c.alignment = { horizontal: "center" };
  };
  line(1, "MEAN PERCENTAGE SCORE (MPS) – TERM EXAM", true, 14);
  line(
    2,
    `${first.school.name ?? ""}  ·  School Year ${first.schoolYear ?? ""}`,
  );
  line(
    3,
    `Grade ${first.gradeLevel} - ${first.section}  ·  ${first.course}  ·  ${first.teacher}`,
  );
  line(4, "MPS = Mean ÷ No. of items × 100", false, 9);

  const H = 6;
  heads.forEach((h, i) => {
    const c = ws.getCell(H, i + 1);
    c.value = h;
    c.font = { bold: true, size: 9, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    c.border = border;
  });
  ws.getRow(H).height = 30;

  let row = H + 1;
  for (const r of records) {
    const m = termExamMps(r);
    if (!m) {
      ws.getCell(row, 1).value = `TERM ${r.term}`;
      ws.mergeCells(row, 2, row, W);
      ws.getCell(row, 2).value = "No term exam with a perfect score yet.";
      for (let k = 1; k <= W; k++) ws.getCell(row, k).border = border;
      row++;
      continue;
    }
    ws.mergeCells(row, 1, row + 2, 1);
    ws.getCell(row, 1).value = `TERM ${r.term}`;
    for (const x of m.rows) {
      const values = [
        x.label,
        x.learners,
        x.takers,
        x.takers ? x.total : null,
        x.items,
        x.mean,
        x.mps,
        x.level,
      ];
      values.forEach((v, i) => (ws.getCell(row, i + 2).value = v));
      for (let k = 1; k <= W; k++) {
        const c = ws.getCell(row, k);
        c.border = border;
        c.font = { size: 10, bold: k === 1 || x.label === "Total" };
        c.alignment = {
          horizontal: k === 2 ? "left" : "center",
          vertical: "middle",
        };
      }
      row++;
    }
  }

  row += 2;
  ws.getCell(row, 2).value = "Prepared by:";
  ws.getCell(row + 2, 2).value = first.teacher;
  ws.getCell(row + 2, 2).font = { bold: true };
  ws.getCell(row + 2, 2).border = { bottom: thin };
  ws.getCell(row + 3, 2).value = "Subject Teacher";

  ws.getColumn(1).width = 10;
  ws.getColumn(2).width = 16;
  for (let k = 3; k <= 8; k++) ws.getColumn(k).width = 12;
  ws.getColumn(9).width = 30;
}
