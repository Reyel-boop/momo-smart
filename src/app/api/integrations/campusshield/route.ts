/**
 * CampusShield Pro → Momo: each QR scan (Time In) or absent mark made in
 * CampusShield is copied into the learner's daily attendance here, so the
 * adviser's Advisory page and School Form 2 fill themselves. CampusShield
 * already texts the guardian, so Momo does not text again (smsSentAt set).
 *
 * POST, header `x-campusshield-key: <CAMPUSSHIELD_SYNC_KEY>`, JSON:
 * { student: { name, gradeSection?, gender?, lrn? }, date: "YYYY-MM-DD",
 *   status: "present" | "late" | "absent" | "excused", at?: epoch ms }
 */
import { timingSafeEqual } from "node:crypto";

import { env } from "~/env";
import { db } from "~/server/db";
import { dateOf } from "~/server/lib/student-qr";

const STATUS = { present: "PRESENT", late: "TARDY", absent: "ABSENT", excused: "EXCUSED" } as const;

const keyOk = (given: string | null) => {
  const want = env.CAMPUSSHIELD_SYNC_KEY;
  if (!want || !given) return false;
  const a = Buffer.from(want);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
};

/** "Dela Cruz, Juan P." → {"dela","cruz","juan"} (initials dropped). */
const words = (name: string) =>
  new Set(
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 1),
  );
const sameName = (a: Set<string>, b: Set<string>) => {
  const [small, big] = a.size <= b.size ? [a, b] : [b, a];
  if (small.size < 2) return false;
  for (const w of small) if (!big.has(w)) return false;
  return true;
};

export async function POST(req: Request) {
  if (!keyOk(req.headers.get("x-campusshield-key"))) {
    return Response.json({ ok: false, error: "Wrong or missing key." }, { status: 401 });
  }
  const body = (await req.json().catch(() => null)) as {
    student?: { name?: string; gradeSection?: string; gender?: string; lrn?: string };
    date?: string;
    status?: string;
    at?: number;
  } | null;
  const name = body?.student?.name?.trim();
  const status = STATUS[body?.status as keyof typeof STATUS];
  if (!name || !status || !body?.date || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
    return Response.json({ ok: false, error: "Needs student.name, date and status." }, { status: 400 });
  }

  // Find the learner: by LRN if sent, else by name (narrowed to the section
  // named in CampusShield's grade/section when it matches a Momo section).
  type Learner = { id: string; sectionId: string | null; sex: string | null };
  let learner: Learner | null = null;
  const lrn = body.student?.lrn?.replace(/\D/g, "");
  if (lrn) {
    learner = await db.studentProfile.findUnique({ where: { studentNumber: lrn }, select: { id: true, sectionId: true, sex: true } });
  }
  if (!learner) {
    const target = words(name);
    const candidates = await db.studentProfile.findMany({
      where: { sectionId: { not: null }, user: { isActive: true } },
      select: { id: true, sectionId: true, sex: true, user: { select: { name: true } }, section: { select: { name: true } } },
    });
    let matches = candidates.filter((c) => c.user.name && sameName(words(c.user.name), target));
    const gs = body.student?.gradeSection?.toLowerCase() ?? "";
    if (matches.length > 1 && gs) {
      const inSection = matches.filter((c) => c.section && gs.includes(c.section.name.toLowerCase()));
      if (inSection.length) matches = inSection;
    }
    if (matches.length === 1) learner = matches[0]!;
    else {
      console.warn(`[campusshield] ${matches.length ? "several" : "no"} Momo learner(s) named "${name}" (${body.student?.gradeSection ?? "no section"})`);
      return Response.json({ ok: false, error: matches.length ? "Several Momo learners have this name." : "No Momo learner with this name." }, { status: 404 });
    }
  }
  if (!learner.sectionId) {
    return Response.json({ ok: false, error: "This learner has no section in Momo." }, { status: 409 });
  }

  const date = dateOf(body.date);
  const at = typeof body.at === "number" && body.at > 0 ? new Date(body.at) : new Date();
  await db.dailyAttendance.upsert({
    where: { studentId_date: { studentId: learner.id, date } },
    create: { homeroomId: learner.sectionId, studentId: learner.id, date, status, scannedAt: status === "ABSENT" ? null : at, smsSentAt: new Date() },
    update: { status, ...(status === "ABSENT" ? {} : { scannedAt: at }), smsSentAt: new Date() },
  });
  // Fill in M/F for SF2 if Momo doesn't have it yet.
  const g = body.student?.gender?.toLowerCase();
  const sex = g?.startsWith("m") ? "M" : g?.startsWith("f") ? "F" : null;
  if (sex && !learner.sex) await db.studentProfile.update({ where: { id: learner.id }, data: { sex } });

  return Response.json({ ok: true });
}
