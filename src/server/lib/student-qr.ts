import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { env } from "~/env";

/**
 * A student's Momo QR for daily attendance: "MOMO1:<student id>:<signature>".
 * The signature (an HMAC with the server secret) means a QR can't be made up
 * for someone else; the adviser still sees the name and photo after each scan.
 */
const sign = (studentId: string) =>
  createHmac("sha256", env.AUTH_SECRET ?? "momo-dev-secret")
    .update(`qr:${studentId}`)
    .digest("base64url")
    .slice(0, 16);

export const studentQr = (studentId: string) =>
  `MOMO1:${studentId}:${sign(studentId)}`;

/** The student id in a scanned Momo QR, or null if it isn't a valid one. */
export function readStudentQr(text: string): string | null {
  const parts = text.trim().split(":");
  if (parts.length !== 3 || parts[0] !== "MOMO1") return null;
  const [, id, sig] = parts as [string, string, string];
  const expected = Buffer.from(sign(id));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given)
    ? id
    : null;
}

/** Today's date in the Philippines as a UTC-midnight Date (for @db.Date). */
export function manilaDate(at = new Date()): Date {
  const ymd = at.toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
  return new Date(`${ymd}T00:00:00.000Z`);
}

/** "2026-12-08" → UTC-midnight Date. */
export const dateOf = (ymd: string) => new Date(`${ymd}T00:00:00.000Z`);
