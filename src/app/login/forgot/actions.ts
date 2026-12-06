"use server";

import { z } from "zod";

import { emailReady } from "~/server/lib/email";
import { requestResetCode, resetWithCode } from "~/server/lib/password-reset";

const who = z.string().trim().min(1, "Enter your email or LRN.").max(200);

export async function sendResetCode(
  identifier: string,
): Promise<{ ok: boolean; error?: string }> {
  const parsed = who.safeParse(identifier);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  if (!emailReady())
    return {
      ok: false,
      error: "Password reset by email isn't available yet. Ask your teacher or the school admin to reset your password.",
    };
  try {
    await requestResetCode(parsed.data);
  } catch (error) {
    console.error("[forgot-password] send failed", error);
    return { ok: false, error: "We couldn't send the email right now. Please try again in a few minutes." };
  }
  // Same answer whether or not the account exists.
  return { ok: true };
}

const resetSchema = z.object({
  identifier: who,
  code: z.string().trim().regex(/^\d{6}$/, "The code has 6 digits."),
  password: z.string().min(8, "Use at least 8 characters.").max(200),
});

export async function resetPassword(input: {
  identifier: string;
  code: string;
  password: string;
}): Promise<{ ok: boolean; error?: string }> {
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };
  return resetWithCode(parsed.data.identifier, parsed.data.code, parsed.data.password);
}
