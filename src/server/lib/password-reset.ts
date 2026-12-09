import "server-only";

import { hash } from "bcryptjs";
import { createHmac, randomBytes, randomInt } from "node:crypto";

import { env } from "~/env";
import { forgetAccount } from "~/server/auth/config";
import { accountWhere } from "~/server/auth/identifier";
import { db } from "~/server/db";
import { sendEmail } from "~/server/lib/email";

/**
 * "Forgot password": a 6-digit code emailed to the account's address.
 *
 * Codes live in the VerificationToken table (no extra table needed):
 *   reset:<userId>      the current code (only its HMAC), valid 15 minutes
 *   resetsent:<userId>  one row per email sent, kept 1 hour (max 5 an hour)
 *   resetfail:<userId>  one row per wrong code, kept 1 hour (5 wrong = locked)
 */
const CODE_MINUTES = 15;
const HOUR = 60 * 60 * 1000;
const MAX_SENDS_PER_HOUR = 5;
const MAX_WRONG_PER_HOUR = 5;
const RESEND_AFTER_MS = 60 * 1000;

const digest = (userId: string, code: string) =>
  createHmac("sha256", env.AUTH_SECRET ?? "momo-dev-secret")
    .update(`${userId}:${code}`)
    .digest("hex");

const looksLikeEmail = (v: string | null | undefined): v is string =>
  !!v && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

async function count(identifier: string) {
  return db.verificationToken.count({
    where: { identifier, expires: { gt: new Date() } },
  });
}

async function mark(identifier: string) {
  await db.verificationToken.create({
    data: {
      identifier,
      token: `${identifier}:${randomBytes(16).toString("hex")}`,
      expires: new Date(Date.now() + HOUR),
    },
  });
}

/**
 * Emails a code to the account matching an email or LRN. Says nothing about
 * whether the account exists (the caller always shows the same message).
 */
export async function requestResetCode(identifier: string): Promise<void> {
  const user = await db.user.findFirst({
    where: accountWhere(identifier),
    select: { id: true, name: true, email: true, isActive: true },
  });
  if (!user?.isActive || !looksLikeEmail(user.email)) return;

  // Tidy up this person's expired rows.
  await db.verificationToken.deleteMany({
    where: {
      identifier: {
        in: [
          `reset:${user.id}`,
          `resetsent:${user.id}`,
          `resetfail:${user.id}`,
        ],
      },
      expires: { lte: new Date() },
    },
  });
  if ((await count(`resetfail:${user.id}`)) >= MAX_WRONG_PER_HOUR) return;
  if ((await count(`resetsent:${user.id}`)) >= MAX_SENDS_PER_HOUR) return;
  const current = await db.verificationToken.findFirst({
    where: { identifier: `reset:${user.id}` },
    select: { expires: true },
  });
  // One email a minute at most (a double tap doesn't send two).
  if (
    current &&
    current.expires.getTime() - CODE_MINUTES * 60 * 1000 >
      Date.now() - RESEND_AFTER_MS
  )
    return;

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.$transaction([
    db.verificationToken.deleteMany({
      where: { identifier: `reset:${user.id}` },
    }),
    db.verificationToken.create({
      data: {
        identifier: `reset:${user.id}`,
        token: digest(user.id, code),
        expires: new Date(Date.now() + CODE_MINUTES * 60 * 1000),
      },
    }),
  ]);
  await mark(`resetsent:${user.id}`);

  const hello = user.name ? `Hi ${user.name.split(" ")[0]},` : "Hi,";
  await sendEmail(
    user.email,
    `Your Momo Smart code: ${code}`,
    `${hello}\n\nYour code to reset your Momo Smart password is ${code}\n\nIt works for ${CODE_MINUTES} minutes. If you didn't ask for this, ignore this email; your password stays the same.\n\nMomo Smart · www.momo-smart.com`,
    `<div style="font-family:Arial,sans-serif;font-size:15px;color:#1f2937;max-width:480px">
<p>${hello.replace(/[<>&]/g, "")}</p>
<p>Your code to reset your Momo Smart password is:</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:16px 0">${code}</p>
<p>It works for ${CODE_MINUTES} minutes. If you didn't ask for this, ignore this email; your password stays the same.</p>
<p style="color:#6b7280;font-size:13px">Momo Smart · www.momo-smart.com</p>
</div>`,
  );
}

export type ResetResult = { ok: true } | { ok: false; error: string };

/** Checks the code and, if right, sets the new password. */
export async function resetWithCode(
  identifier: string,
  code: string,
  newPassword: string,
): Promise<ResetResult> {
  const wrong = {
    ok: false,
    error:
      "That code is wrong or has expired. Check the email or ask for a new code.",
  } as const;
  const user = await db.user.findFirst({
    where: accountWhere(identifier),
    select: { id: true, isActive: true },
  });
  if (!user?.isActive) return wrong;
  if ((await count(`resetfail:${user.id}`)) >= MAX_WRONG_PER_HOUR)
    return {
      ok: false,
      error: "Too many wrong codes. Wait an hour, then ask for a new code.",
    };

  const row = await db.verificationToken.findFirst({
    where: { identifier: `reset:${user.id}`, expires: { gt: new Date() } },
    select: { token: true },
  });
  if (row?.token !== digest(user.id, code.trim())) {
    await mark(`resetfail:${user.id}`);
    return wrong;
  }

  await db.$transaction([
    db.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hash(newPassword, 10),
        mustChangePassword: false,
      },
    }),
    db.verificationToken.deleteMany({
      where: {
        identifier: { in: [`reset:${user.id}`, `resetfail:${user.id}`] },
      },
    }),
  ]);
  forgetAccount(user.id);
  return { ok: true };
}
