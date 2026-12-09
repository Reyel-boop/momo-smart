import type ExcelJS from "exceljs";

import type { classRecord } from "~/server/lib/class-record";

type Record = Awaited<ReturnType<typeof classRecord>>;
const COMPS = ["WW", "PT", "QA"] as const;
const NAMES = {
  WW: "WRITTEN WORKS",
  PT: "PERFORMANCE TASKS",
  QA: "EXAMS",
} as const;
const FILL = { WW: "FFDBEAFE", PT: "FFDCFCE7", QA: "FFFEF3C7" } as const;

const thin = { style: "thin" as const, color: { argb: "FF64748B" } };
const border = { top: thin, left: thin, bottom: thin, right: thin };

/** One term's class record on its own sheet, DepEd layout. */
export function addSheet(book: ExcelJS.Workbook, r: Record) {
  const ws = book.addWorksheet(
    r.singleTerm ? "Class record" : `Term ${r.term}`,
    {
      pageSetup: {
        orientation: "landscape",
        paperSize: 5,
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
      },
      views: [{ state: "frozen", xSplit: 2, ySplit: 7 }],
    },
  );
  const width = 2 + COMPS.reduce((s, c) => s + r.columns[c].length + 3, 0) + 2;

  ws.mergeCells(1, 1, 1, width);
  ws.getCell(1, 1).value = "CLASS RECORD";
  ws.getCell(1, 1).font = { bold: true, size: 14 };
  ws.getCell(1, 1).alignment = { horizontal: "center" };
  ws.mergeCells(2, 1, 2, width);
  ws.getCell(2, 1).value = "(Pursuant to DepEd Order No. 015, s. 2026)";
  ws.getCell(2, 1).font = { italic: true, size: 9 };
  ws.getCell(2, 1).alignment = { horizontal: "center" };
  ws.getRow(3).values = [
    "",
    `School: ${r.school.name}`,
    "",
    "",
    "",
    `School ID: ${r.school.depedId ?? ""}`,
    "",
    "",
    "",
    `School Year: ${r.schoolYear}`,
  ];
  ws.getRow(4).values = [
    "",
    `Section: ${r.section}`,
    "",
    "",
    "",
    `Subject: ${r.course}`,
    "",
    "",
    "",
    `Teacher: ${r.teacher}`,
    "",
    "",
    "",
    r.singleTerm ? "One-term subject" : `Term ${r.term}`,
  ];
  [3, 4].forEach((n) => (ws.getRow(n).font = { size: 10, bold: true }));

  // Header rows 5–7: component names, item titles, highest possible scores.
  let col = 3;
  ws.mergeCells(5, 1, 7, 1);
  ws.getCell(5, 1).value = "#";
  ws.mergeCells(5, 2, 7, 2);
  ws.getCell(5, 2).value = "LEARNERS' NAMES";
  for (const c of COMPS) {
    const cols = r.columns[c];
    const span = cols.length + 3;
    ws.mergeCells(5, col, 5, col + span - 1);
    ws.getCell(5, col).value = `${NAMES[c]} (${r.weights[c]}%)`;
    const highest = cols.reduce((s, x) => s + x.possible, 0);
    cols.forEach((x, i) => {
      ws.getCell(6, col + i).value = x.title;
      // A Summative Test with no perfect score yet stays blank to fill in.
      ws.getCell(7, col + i).value = x.placeholder ? null : x.possible;
    });
    ws.getCell(6, col + cols.length).value = "Total";
    ws.getCell(7, col + cols.length).value = highest;
    ws.getCell(6, col + cols.length + 1).value = "PS";
    ws.getCell(7, col + cols.length + 1).value = 100;
    ws.getCell(6, col + cols.length + 2).value = "WS";
    ws.getCell(7, col + cols.length + 2).value = `${r.weights[c]}%`;
    for (let k = col; k < col + span; k++) {
      for (const row of [5, 6, 7])
        ws.getCell(row, k).fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: FILL[c] },
        };
    }
    col += span;
  }
  ws.mergeCells(5, col, 7, col);
  ws.getCell(5, col).value = "Initial Grade";
  ws.mergeCells(5, col + 1, 7, col + 1);
  ws.getCell(5, col + 1).value = "Term Grade";
  for (const row of [5, 6, 7]) {
    for (let k = 1; k <= width; k++) {
      const cell = ws.getCell(row, k);
      cell.font = { bold: true, size: 9 };
      cell.alignment = {
        horizontal: "center",
        vertical: "middle",
        wrapText: true,
      };
      cell.border = border;
    }
  }

  // Learners: males, then females, then anyone without M/F.
  let rowNo = 8;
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
        values.push(t.possible ? t.score : null, t.ps, t.ws);
      }
      values.push(l.initial, l.grade);
      const row = ws.getRow(rowNo);
      row.values = values;
      for (let k = 1; k <= width; k++) {
        const cell = row.getCell(k);
        cell.border = border;
        cell.font = { size: 10, bold: k === width };
        if (k > 2) cell.alignment = { horizontal: "center" };
      }
      if (l.grade !== null && l.grade < 75)
        row.getCell(width).font = {
          size: 10,
          bold: true,
          color: { argb: "FFB91C1C" },
        };
      rowNo++;
    }
  }

  rowNo += 1;
  ws.getCell(rowNo, 2).value =
    "PS = total ÷ highest possible × 100. WS = PS × weight. Initial Grade = sum of WS. Term Grade from the Adjusted Transmutation Table (SY 2026–2027). Blank = not checked or excused.";
  ws.getCell(rowNo, 2).font = { italic: true, size: 8 };
  ws.getCell(rowNo + 3, 2).value = r.teacher;
  ws.getCell(rowNo + 4, 2).value = "Subject Teacher";
  ws.getCell(rowNo + 3, 2).font = { bold: true };

  ws.getColumn(1).width = 4;
  ws.getColumn(2).width = 30;
  for (let k = 3; k <= width; k++) ws.getColumn(k).width = 7.5;
  ws.getRow(6).height = 30;
}
