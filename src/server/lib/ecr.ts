/**
 * Fills DepEd's official E-Class Record (Grades 7–10, public/ecr/*.xlsx) for
 * one class: the INPUT DATA sheet (school, section, teacher, subject and
 * learners' names) and, unless a blank copy is asked for, each term's scores
 * in the quarter sheets (10 Written Works, 10 Performance Tasks, the
 * Quarterly Assessment, with highest possible scores). Teachers keep typing
 * in Excel; DepEd's own formulas compute PS, WS and grades.
 *
 * The 2015 templates are brought in line with DO 015, s. 2026: the new
 * weights, the Adjusted Transmutation Table for SY 2026–2027, and a final
 * grade from 3 terms (one for a one-term subject) instead of 4 quarters.
 *
 * The files are edited at the XML level (only the cells written), so every
 * format, formula, protection and hidden sheet of the template stays as is.
 */
import JSZip from "jszip";

import type { classRecord } from "~/server/lib/class-record";

type Record = Awaited<ReturnType<typeof classRecord>>;
type Value = number | string | null;

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/** Column letters ↔ numbers. */
const colNum = (letters: string) =>
  letters.split("").reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
const split = (ref: string) => {
  const m = /^([A-Z]+)(\d+)$/.exec(ref)!;
  return { col: colNum(m[1]!), row: Number(m[2]) };
};

/** Writes a value into a cell of a worksheet's XML, keeping its style. */
function setCell(xml: string, ref: string, value: Value): string {
  const { col, row } = split(ref);
  const cellRe = new RegExp(`<c r="${ref}"(\\s[^>]*?)?(?:/>|>[\\s\\S]*?</c>)`);
  const found = cellRe.exec(xml);
  const style = found ? (/\ss="(\d+)"/.exec(found[0])?.[1] ?? null) : null;
  const s = style ? ` s="${style}"` : "";
  const cell =
    value === null || value === ""
      ? `<c r="${ref}"${s}/>`
      : typeof value === "number"
        ? `<c r="${ref}"${s}><v>${value}</v></c>`
        : `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${esc(value)}</t></is></c>`;
  if (found)
    return (
      xml.slice(0, found.index) +
      cell +
      xml.slice(found.index + found[0].length)
    );

  // Not in the file yet: put it in its row, in column order.
  const rowRe = new RegExp(
    `<row r="${row}"(\\s[^>]*)?(?:/>|>([\\s\\S]*?)</row>)`,
  );
  const r = rowRe.exec(xml);
  if (!r) {
    const rows = [...xml.matchAll(/<row r="(\d+)"/g)];
    const after = rows.find((m) => Number(m[1]) > row);
    const newRow = `<row r="${row}">${cell}</row>`;
    if (after?.index !== undefined)
      return xml.slice(0, after.index) + newRow + xml.slice(after.index);
    return xml.replace("</sheetData>", `${newRow}</sheetData>`);
  }
  const open = r[0].endsWith("/>")
    ? r[0].slice(0, -2) + ">"
    : r[0].slice(0, r[0].indexOf(">") + 1);
  const inner = r[2] ?? "";
  const cells = [...inner.matchAll(/<c r="([A-Z]+)\d+"/g)];
  const next = cells.find((m) => colNum(m[1]!) > col);
  const newInner =
    next?.index !== undefined
      ? inner.slice(0, next.index) + cell + inner.slice(next.index)
      : inner + cell;
  return (
    xml.slice(0, r.index) +
    `${open}${newInner}</row>` +
    xml.slice(r.index + r[0].length)
  );
}

/** Adjusted Transmutation Table (DO 015 s. 2026, Annex D): [from, grade]. */
const TRANSMUTATION: Array<[number, number]> = [
  [0, 60],
  [4.68, 61],
  [9.35, 62],
  [14.01, 63],
  [18.68, 64],
  [23.35, 65],
  [28.01, 66],
  [32.68, 67],
  [37.34, 68],
  [42.01, 69],
  [46.67, 70],
  [51.34, 71],
  [56.01, 72],
  [60.67, 73],
  [65.34, 74],
  [70, 75],
  [71.18, 76],
  [72.36, 77],
  [73.54, 78],
  [74.72, 79],
  [75.9, 80],
  [77.08, 81],
  [78.26, 82],
  [79.44, 83],
  [80.62, 84],
  [81.8, 85],
  [82.98, 86],
  [84.16, 87],
  [85.34, 88],
  [86.52, 89],
  [87.7, 90],
  [88.88, 91],
  [90.06, 92],
  [91.24, 93],
  [92.42, 94],
  [93.6, 95],
  [94.78, 96],
  [95.96, 97],
  [97.14, 98],
  [98.32, 99],
  [99.5, 100],
];

const WW_COLS = ["F", "G", "H", "I", "J", "K", "L", "M", "N", "O"];
const PT_COLS = ["S", "T", "U", "V", "W", "X", "Y", "Z", "AA", "AB"];
/** Where things are in each template. */
const LAYOUT = {
  jhs: { male: [12, 61], female: [63, 112], highest: 10, subject: "AG7" },
  shs: { male: [13, 62], female: [64, 113], highest: 11, subject: "AE7" },
} as const;

/**
 * SHS weights per track in the template's hidden Helper table (AQ2:AW5), set
 * to DO 015 s. 2026 Table 10 for Grade 11 (Strengthened SHS). Grade 12 keeps
 * DO 8, s. 2015 weights this school year (DO 015 item 49).
 */
const SHS_G11: Array<[number, number, number]> = [
  [20, 50, 30], // Core Subject (All Tracks)
  [20, 50, 30], // Academic Track: other SHS academic electives
  [20, 80, 0], // Work Immersion / culminating activity
  [15, 65, 20], // TVL / Sports / Arts and Design: TechPro electives
];
const TERM_NAMES = [
  "TERM 1",
  "TERM 2",
  "TERM 3",
  "(Not used: DO 015 has 3 terms)",
];

/** SF1-style "LAST, FIRST MIDDLE" when Momo has the name parts. */
export type EcrLearner = { id: string; name: string; sex: string | null };

/** Fits a component's columns into the template's slots (extra ones are combined in the last). */
function fit(cols: Record["columns"]["WW"], slots: number) {
  if (cols.length <= slots)
    return cols.map((c) => ({ ids: [c.id], possible: c.possible }));
  const head = cols
    .slice(0, slots - 1)
    .map((c) => ({ ids: [c.id], possible: c.possible }));
  const rest = cols.slice(slots - 1);
  return [
    ...head,
    {
      ids: rest.map((c) => c.id),
      possible: rest.reduce((s, c) => s + c.possible, 0),
    },
  ];
}

export async function buildEcr(opts: {
  template: ArrayBuffer;
  header: {
    region: string;
    division: string;
    school: string;
    schoolId: string;
    schoolYear: string;
    gradeSection: string;
    teacher: string;
    subject: string;
  };
  learners: EcrLearner[];
  /** Term 1–3 records (index 0 = term 1); null = leave blank. */
  terms: Array<Record | null>;
  weights: { WW: number; PT: number; QA: number };
  singleTerm: boolean;
  /** MAPEH files: names only (their quarter sheets are Music/Arts/PE/Health). */
  namesOnly: boolean;
  /** Grades 7–10 template, or the SHS one (gradeLevel 11 or 12). */
  layout?: "jhs" | "shs";
  gradeLevel?: number | null;
}): Promise<{ file: Buffer; skipped: number }> {
  const kind = opts.layout ?? "jhs";
  const L = LAYOUT[kind];
  const shs = kind === "shs";
  const zip = await JSZip.loadAsync(opts.template);
  const workbook = await zip.file("xl/workbook.xml")!.async("string");
  const rels = await zip.file("xl/_rels/workbook.xml.rels")!.async("string");
  const target = (rid: string) =>
    /Target="([^"]+)"/.exec(
      new RegExp(`<Relationship[^>]*Id="${rid}"[^>]*>`).exec(rels)?.[0] ?? "",
    )?.[1];
  const sheets = [
    ...workbook.matchAll(/<sheet name="([^"]+)"[^>]*r:id="(rId\d+)"/g),
  ].map((m) => ({
    name: m[1]!,
    path: `xl/${target(m[2]!)?.replace(/^\/?xl\//, "")}`,
  }));
  const read = (path: string) => zip.file(path)!.async("string");

  // Learners into rows: males 12–61, females 63–112 (no sex: with the males).
  const rowOf = new Map<string, number>();
  let m: number = L.male[0];
  let f: number = L.female[0];
  let skipped = 0;
  for (const l of opts.learners) {
    if (l.sex === "F") {
      if (f <= L.female[1]) rowOf.set(l.id, f++);
      else skipped++;
    } else if (m <= L.male[1]) rowOf.set(l.id, m++);
    else skipped++;
  }

  // INPUT DATA.
  const input = sheets.find((s) => /input data/i.test(s.name))!;
  let x = await read(input.path);
  const h = opts.header;
  for (const [ref, v] of [
    ["G4", h.region],
    ["O4", h.division],
    ["G5", h.school],
    ["X5", h.schoolId],
    ["AG5", h.schoolYear],
    ["K7", h.gradeSection],
    ["S7", h.teacher],
    [L.subject, h.subject],
  ] as const) {
    x = setCell(x, ref, v || null);
  }
  for (const l of opts.learners) {
    const r = rowOf.get(l.id);
    if (r) x = setCell(x, `B${r}`, l.name);
  }
  zip.file(input.path, x);

  // Quarter sheets: Q1–Q4 (Grades 7–10), or the semester's 1ST and 2ND (SHS).
  const quarters = sheets.filter((s) =>
    shs
      ? /^(1ST|2ND)$/i.test(s.name.trim())
      : /_?Q[1-4]\s*$/i.test(s.name.trim()),
  );
  const pct = (w: number) => `${w}%`;
  for (let q = 0; q < quarters.length; q++) {
    const sheet = quarters[q]!;
    let xml = await read(sheet.path);
    if (shs && !opts.namesOnly) {
      xml = setCell(
        xml,
        "A3",
        opts.gradeLevel === 12
          ? "(DO 8, s. 2015 weights with the DO 015, s. 2026 Adjusted Transmutation Table)"
          : "(Pursuant to DepEd Order No. 015, s. 2026)",
      );
    }
    if (!shs && !opts.namesOnly) {
      xml = setCell(xml, "A3", "(Pursuant to DepEd Order No. 015, s. 2026)");
      xml = setCell(
        xml,
        "A7",
        opts.singleTerm
          ? q === 0
            ? "ONE-TERM SUBJECT"
            : "(Not used: one-term subject)"
          : TERM_NAMES[q]!,
      );
      xml = setCell(xml, "F8", `WRITTEN WORKS (${pct(opts.weights.WW)})`);
      xml = setCell(xml, "S8", `PERFORMANCE TASKS (${pct(opts.weights.PT)})`);
      xml = setCell(xml, "AF8", `EXAMS (${pct(opts.weights.QA)})`);
      xml = setCell(xml, "R10", opts.weights.WW / 100);
      xml = setCell(xml, "AE10", opts.weights.PT / 100);
      xml = setCell(xml, "AH10", opts.weights.QA / 100);
    }
    const rec = opts.namesOnly ? null : (opts.terms[q] ?? null);
    if (rec) {
      const ww = fit(rec.columns.WW, 10);
      const pt = fit(rec.columns.PT, 10);
      const qaPossible = rec.columns.QA.reduce((s, c) => s + c.possible, 0);
      ww.forEach(
        (c, i) => (xml = setCell(xml, `${WW_COLS[i]}${L.highest}`, c.possible)),
      );
      pt.forEach(
        (c, i) => (xml = setCell(xml, `${PT_COLS[i]}${L.highest}`, c.possible)),
      );
      if (qaPossible) xml = setCell(xml, `AF${L.highest}`, qaPossible);
      for (const l of rec.learners) {
        const r = rowOf.get(l.id);
        if (!r) continue;
        const sum = (ids: string[]) => {
          const vals = ids
            .map((id) => l.cells[id])
            .filter((v): v is number => typeof v === "number");
          return vals.length
            ? Math.round(vals.reduce((a, b) => a + b, 0) * 100) / 100
            : null;
        };
        ww.forEach(
          (c, i) => (xml = setCell(xml, `${WW_COLS[i]}${r}`, sum(c.ids))),
        );
        pt.forEach(
          (c, i) => (xml = setCell(xml, `${PT_COLS[i]}${r}`, sum(c.ids))),
        );
        if (qaPossible)
          xml = setCell(xml, `AF${r}`, sum(rec.columns.QA.map((c) => c.id)));
      }
    }
    zip.file(sheet.path, xml);
  }

  if (shs && !opts.namesOnly) {
    const helper = sheets.find((s) => /helper/i.test(s.name));
    if (helper) {
      let xml = await read(helper.path);
      // Adjusted Transmutation Table (AX1:AY41: from, grade).
      TRANSMUTATION.forEach(([from, grade], i) => {
        xml = setCell(xml, `AX${i + 1}`, from);
        xml = setCell(xml, `AY${i + 1}`, grade);
      });
      if (opts.gradeLevel !== 12) {
        SHS_G11.forEach(([ww, pt, qa], i) => {
          const r = i + 2;
          xml = setCell(xml, `AR${r}`, `WRITTEN WORK (${ww}%)`);
          xml = setCell(xml, `AS${r}`, `PERFORMANCE TASKS (${pt}%)`);
          xml = setCell(xml, `AT${r}`, `EXAMS (${qa}%)`);
          xml = setCell(xml, `AU${r}`, ww / 100);
          xml = setCell(xml, `AV${r}`, pt / 100);
          xml = setCell(xml, `AW${r}`, qa / 100);
        });
      }
      // The template's maker's email addresses (cells and mailto links):
      // not ours to hand out.
      xml = setCell(xml, "AQ7", null);
      xml = setCell(xml, "AQ8", null);
      xml = xml
        .replace(/<hyperlink\b[^>]*ref="AQ[78]"[^>]*\/>/g, "")
        .replace(/<hyperlinks>\s*<\/hyperlinks>/g, "");
      zip.file(helper.path, xml);
      const relsPath = helper.path.replace(
        /worksheets\/([^/]+)$/,
        "worksheets/_rels/$1.rels",
      );
      const helperRels = zip.file(relsPath);
      if (helperRels) {
        zip.file(
          relsPath,
          (await helperRels.async("string")).replace(
            /<Relationship\b[^>]*Target="mailto:[^"]*"[^>]*\/>/g,
            "",
          ),
        );
      }
    }
  }

  if (!shs && !opts.namesOnly) {
    // Adjusted Transmutation Table into the hidden sheet (G2:J42).
    const hidden = sheets.find((s) => /do not delete/i.test(s.name));
    if (hidden) {
      let xml = await read(hidden.path);
      TRANSMUTATION.forEach(([from, grade], i) => {
        const next = TRANSMUTATION[i + 1];
        xml = setCell(xml, `G${i + 2}`, from);
        xml = setCell(
          xml,
          `I${i + 2}`,
          next ? Math.round((next[0] - 0.01) * 100) / 100 : 100,
        );
        xml = setCell(xml, `J${i + 2}`, grade);
      });
      zip.file(hidden.path, xml);
    }
    // Final grade: the average of 3 terms (or term 1 alone for a one-term subject).
    const summary = sheets.find((s) => /summary/i.test(s.name));
    if (summary) {
      let xml = await read(summary.path);
      xml = xml.replace(
        /<f([^>]*)>([^<]*)<\/f>/g,
        (all, attrs: string, formula: string) => {
          if (!/AVERAGE\(|PASSED/.test(formula)) return all;
          let out = formula
            .replace(/,\$?R\d+=""/g, "")
            .replace(
              /AVERAGE\((\$?F\d+),(\$?J\d+),(\$?N\d+),\$?R\d+\)/g,
              opts.singleTerm ? "AVERAGE($1)" : "AVERAGE($1,$2,$3)",
            );
          if (opts.singleTerm) out = out.replace(/,\$?[JN]\d+=""/g, "");
          return `<f${attrs}>${out}</f>`;
        },
      );
      zip.file(summary.path, xml);
    }
  }

  // No email addresses from the template's makers in what we hand out.
  const ss = zip.file("xl/sharedStrings.xml");
  if (ss) {
    zip.file(
      "xl/sharedStrings.xml",
      (await ss.async("string")).replace(
        /(<t[^>]*>)(?:mailto:)?[\w.+-]+@[\w-]+(?:\.[\w-]+)+(<\/t>)/g,
        "$1$2",
      ),
    );
  }

  // Recalculate everything when the file is opened.
  zip.file(
    "xl/workbook.xml",
    workbook.replace(
      /<calcPr([^>]*?)\/>/,
      (_m, attrs: string) =>
        `<calcPr${attrs.replace(/\sfullCalcOnLoad="\d"/, "")} fullCalcOnLoad="1"/>`,
    ),
  );
  // Cached results are stale now; Excel rebuilds the chain.
  zip.remove("xl/calcChain.xml");
  const ct = await zip.file("[Content_Types].xml")!.async("string");
  zip.file(
    "[Content_Types].xml",
    ct.replace(/<Override[^>]*calcChain[^>]*\/>/, ""),
  );
  const wbRels = rels.replace(/<Relationship[^>]*calcChain[^>]*\/>/, "");
  zip.file("xl/_rels/workbook.xml.rels", wbRels);

  const file = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
  });
  return { file, skipped };
}
