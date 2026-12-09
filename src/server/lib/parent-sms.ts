import "server-only";

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

import { env } from "~/env";
import type { PrismaClient } from "../../../generated/prisma";

/**
 * Attendance texts to parents, sent from the teacher's own Android phone
 * through SMS Gateway for Android (sms-gate.app, cloud mode): Momo asks the
 * gateway to send, and the phone sends with the teacher's SIM and load.
 * Only to parents who agreed (parentSmsConsent), and only for today's scans.
 */
const API = "https://api.sms-gate.app/3rdparty/v1/messages";

const key = () =>
  createHash("sha256")
    .update(`sms-gateway:${env.AUTH_SECRET ?? "momo-dev-secret"}`)
    .digest();

/** Encrypts the gateway password for storage. */
export function sealSecret(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), body]
    .map((b) => b.toString("base64url"))
    .join(".");
}

function openSecret(sealed: string): string {
  const [iv, tag, body] = sealed
    .split(".")
    .map((p) => Buffer.from(p, "base64url")) as [Buffer, Buffer, Buffer];
  const d = createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(body), d.final()]).toString("utf8");
}

/** "0917 123 4567" / "639171234567" / "+63 917…" → "+639171234567", else null. */
export function phMobile(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, "");
  let n = digits;
  if (/^09\d{9}$/.test(n)) n = `+63${n.slice(1)}`;
  else if (/^639\d{9}$/.test(n)) n = `+${n}`;
  else if (/^9\d{9}$/.test(n)) n = `+63${n}`;
  return /^\+639\d{9}$/.test(n) ? n : null;
}

type Gateway = { login: string; secret: string };

/** Sends one text through the teacher's phone. Throws with a readable reason. */
export async function sendThroughPhone(
  gw: Gateway,
  phone: string,
  text: string,
): Promise<void> {
  const res = await fetch(API, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${gw.login}:${openSecret(gw.secret)}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ textMessage: { text }, phoneNumbers: [phone] }),
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status === 401 || res.status === 403) {
    throw new Error(
      "The phone's username or password is wrong. Copy them again from the app's Cloud Server section.",
    );
  }
  if (!res.ok)
    throw new Error(
      `The SMS app answered ${res.status}: ${(await res.text()).slice(0, 200)}`,
    );
}

const time = (d: Date) =>
  d.toLocaleTimeString("en-PH", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Manila",
  });
const day = (d: Date) =>
  d.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    timeZone: "Asia/Manila",
  });
const firstName = (name: string) => name.split(/\s+/)[0] ?? name;

/** "Ma'am Reyes" style signature from the adviser's title and name. */
function signature(user: { title: string | null; name: string | null }) {
  const last = user.name?.trim().split(/\s+/).pop() ?? "";
  return [user.title, last].filter(Boolean).join(" ") || "Class adviser";
}

/**
 * Texts parents about one day's attendance. kind "arrival": learners just
 * scanned (once a day each); kind "absent": learners just marked absent.
 * Errors are logged, never shown to the learner flow.
 */
export async function textParents(
  db: PrismaClient,
  adviserUserId: string,
  kind: "arrival" | "absent",
  studentIds: string[],
  date: Date,
): Promise<void> {
  if (!studentIds.length) return;
  const gw = await db.smsGateway.findUnique({
    where: { userId: adviserUserId },
  });
  if (!gw || (kind === "arrival" ? !gw.sendArrival : !gw.sendAbsent)) return;
  const [adviser, rows] = await Promise.all([
    db.user.findUnique({
      where: { id: adviserUserId },
      select: {
        title: true,
        name: true,
        advisory: { select: { name: true, gradeLevel: true }, take: 1 },
      },
    }),
    db.dailyAttendance.findMany({
      where: { studentId: { in: studentIds }, date },
      select: {
        id: true,
        status: true,
        scannedAt: true,
        smsSentAt: true,
        student: {
          select: {
            parentPhone: true,
            parentSmsConsent: true,
            user: { select: { name: true } },
          },
        },
      },
    }),
  ]);
  const room = adviser?.advisory[0];
  const from = `${signature(adviser ?? { title: null, name: null })}${room ? `, Gr ${room.gradeLevel} ${room.name}` : ""}`;

  for (const r of rows) {
    const phone = r.student.parentPhone
      ? phMobile(r.student.parentPhone)
      : null;
    if (!phone || !r.student.parentSmsConsent) continue;
    const name = firstName(r.student.user.name ?? "Your child");
    let text: string;
    if (kind === "arrival") {
      if (r.smsSentAt || (r.status !== "PRESENT" && r.status !== "TARDY"))
        continue;
      const at = time(r.scannedAt ?? new Date());
      text =
        r.status === "TARDY"
          ? `Momo Smart: ${name} arrived LATE at school at ${at} today (${day(date)}). - ${from}`
          : `Momo Smart: ${name} arrived at school at ${at} today (${day(date)}). - ${from}`;
    } else {
      if (r.status !== "ABSENT") continue;
      text = `Momo Smart: ${name} is marked ABSENT today (${day(date)}). If this is wrong, please reply to this number. - ${from}`;
    }
    try {
      await sendThroughPhone(gw, phone, text);
      if (kind === "arrival") {
        await db.dailyAttendance.update({
          where: { id: r.id },
          data: { smsSentAt: new Date() },
        });
      }
    } catch (error) {
      console.error(
        `[parent-sms] ${kind} text not sent`,
        error instanceof Error ? error.message : error,
      );
    }
  }
}
