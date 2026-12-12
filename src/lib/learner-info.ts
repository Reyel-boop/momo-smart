import { z } from "zod";

/**
 * A learner's School Form 1 (School Register) and School Form 10 (Permanent
 * Record) details, kept together in StudentProfile.info. Every field is
 * optional text; dates are "YYYY-MM-DD".
 */
export const learnerInfo = z.object({
  lastName: z.string().max(80).optional(),
  firstName: z.string().max(80).optional(),
  middleName: z.string().max(80).optional(),
  extName: z.string().max(20).optional(),
  birthDate: z.string().max(10).optional(),
  birthPlace: z.string().max(160).optional(),
  motherTongue: z.string().max(60).optional(),
  ipGroup: z.string().max(80).optional(),
  religion: z.string().max(80).optional(),
  houseStreet: z.string().max(160).optional(),
  barangay: z.string().max(80).optional(),
  municipality: z.string().max(80).optional(),
  province: z.string().max(80).optional(),
  fatherName: z.string().max(120).optional(),
  motherName: z.string().max(120).optional(),
  guardianName: z.string().max(120).optional(),
  guardianRelationship: z.string().max(40).optional(),
  contactNumber: z.string().max(40).optional(),
  learningModality: z.string().max(60).optional(),
  remarks: z.string().max(200).optional(),
  // SF10: eligibility for Junior High School enrollment.
  elemSchool: z.string().max(160).optional(),
  elemSchoolId: z.string().max(20).optional(),
  elemSchoolAddress: z.string().max(200).optional(),
  elemGenAverage: z.string().max(10).optional(),
  elemCompleted: z.string().max(10).optional(),
  // SF9: the adviser's comment for each term.
  comment1: z.string().max(300).optional(),
  comment2: z.string().max(300).optional(),
  comment3: z.string().max(300).optional(),
});
export type LearnerInfo = z.infer<typeof learnerInfo>;

/** Reads the stored JSON safely (unknown keys dropped). */
export function readInfo(json: unknown): LearnerInfo {
  const parsed = learnerInfo.safeParse(json ?? {});
  return parsed.success ? parsed.data : {};
}

/** Labels for forms, in SF1 order. */
export const INFO_FIELDS: Array<{
  key: keyof LearnerInfo;
  label: string;
  group: string;
  type?: "date";
}> = [
  { key: "lastName", label: "Last name", group: "Name" },
  { key: "firstName", label: "First name", group: "Name" },
  { key: "middleName", label: "Middle name", group: "Name" },
  { key: "extName", label: "Extension (Jr., III)", group: "Name" },
  { key: "birthDate", label: "Birth date", group: "Birth", type: "date" },
  { key: "birthPlace", label: "Place of birth", group: "Birth" },
  { key: "motherTongue", label: "Mother tongue", group: "Background" },
  { key: "ipGroup", label: "IP (ethnic group)", group: "Background" },
  { key: "religion", label: "Religion", group: "Background" },
  {
    key: "houseStreet",
    label: "House #/ Street/ Sitio/ Purok",
    group: "Address",
  },
  { key: "barangay", label: "Barangay", group: "Address" },
  { key: "municipality", label: "Municipality/ City", group: "Address" },
  { key: "province", label: "Province", group: "Address" },
  { key: "fatherName", label: "Father's name", group: "Parents & guardian" },
  {
    key: "motherName",
    label: "Mother's maiden name",
    group: "Parents & guardian",
  },
  {
    key: "guardianName",
    label: "Guardian (if not parent)",
    group: "Parents & guardian",
  },
  {
    key: "guardianRelationship",
    label: "Guardian's relationship",
    group: "Parents & guardian",
  },
  {
    key: "contactNumber",
    label: "Contact number",
    group: "Parents & guardian",
  },
  { key: "learningModality", label: "Learning modality", group: "Other" },
  { key: "remarks", label: "Remarks", group: "Other" },
  {
    key: "elemSchool",
    label: "Elementary school",
    group: "SF10 · Elementary completion",
  },
  {
    key: "elemSchoolId",
    label: "Its School ID",
    group: "SF10 · Elementary completion",
  },
  {
    key: "elemSchoolAddress",
    label: "Its address",
    group: "SF10 · Elementary completion",
  },
  {
    key: "elemGenAverage",
    label: "General average (Grade 6)",
    group: "SF10 · Elementary completion",
  },
  {
    key: "elemCompleted",
    label: "Date completed",
    group: "SF10 · Elementary completion",
    type: "date",
  },
];

/** Age as of a date (DepEd SF1 uses October 31 of the school year). */
export function ageOn(birthDate: string | undefined, on: Date): number | null {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;
  const [y, m, d] = birthDate.split("-").map(Number) as [
    number,
    number,
    number,
  ];
  let age = on.getUTCFullYear() - y;
  if (
    on.getUTCMonth() + 1 < m ||
    (on.getUTCMonth() + 1 === m && on.getUTCDate() < d)
  )
    age--;
  return age >= 0 && age < 100 ? age : null;
}

const SURNAME_PREFIX =
  /^(de|del|dela|delos|de los|san|sta|sto|santa|santo|van|von|la|las|los)$/i;

const SUFFIX = /^(jr|sr|ii|iii|iv|v|vi)\.?$/i;

/** Pulls "Jr.", "Sr.", "III"… out of a name part. */
function takeSuffix(text: string): { rest: string; ext: string } {
  const words = text.split(" ").filter(Boolean);
  const ext = words.filter((w) => SUFFIX.test(w.replace(/,$/, "")));
  const rest = words.filter((w) => !SUFFIX.test(w.replace(/,$/, "")));
  return {
    rest: rest.join(" ").replace(/,$/, ""),
    ext: ext
      .map((w) => w.replace(/,$/, ""))
      .map((w) => (/^(jr|sr)$/i.test(w) ? `${w}.` : w))
      .map((w) =>
        /^(jr|sr)\.$/i.test(w)
          ? w[0]!.toUpperCase() + w.slice(1).toLowerCase()
          : w.toUpperCase(),
      )
      .join(" "),
  };
}

/**
 * A learner's name split into DepEd parts. Uses the SF1 name parts when
 * saved; otherwise splits the account name (last word = last name).
 */
export function nameParts(
  info: LearnerInfo,
  fallback: string,
): { last: string; first: string; middle: string; ext: string } {
  let last = info.lastName?.trim() ?? "";
  let first = info.firstName?.trim() ?? "";
  let middle = info.middleName?.trim() ?? "";
  const exts: string[] = [info.extName?.trim() ?? ""];
  if (!last) {
    const raw = fallback.trim().replace(/\s+/g, " ");
    middle = "";
    if (raw.includes(",")) {
      const [l, ...rest] = raw.split(",").map((x) => x.trim());
      last = l ?? "";
      first = rest.filter(Boolean).join(" ");
    } else {
      const { rest, ext } = takeSuffix(raw);
      exts.push(ext);
      const words = rest.split(" ");
      let i = words.length - 1;
      while (i > 1 && SURNAME_PREFIX.test(words[i - 1]!)) i--;
      last = words.slice(i).join(" ");
      first = words.slice(0, i).join(" ");
    }
  }
  for (const part of ["last", "first"] as const) {
    const { rest, ext } = takeSuffix(part === "last" ? last : first);
    if (part === "last") last = rest;
    else first = rest;
    exts.push(ext);
  }
  const ext = [...new Set(exts.filter(Boolean))].join(" ");
  return { last, first, middle, ext };
}

/** "LastName, FirstName, M., Jr." for class records and DepEd forms. */
export function recordName(
  info: LearnerInfo,
  fallback: string,
): { name: string; sortKey: string } {
  const { last, first, middle, ext } = nameParts(info, fallback);
  const mi = middle ? `${middle[0]!.toUpperCase()}.` : "";
  const name = [last, first, mi, ext].filter(Boolean).join(", ").toUpperCase();
  return { name, sortKey: `${last} ${first} ${middle}`.toLowerCase() };
}
