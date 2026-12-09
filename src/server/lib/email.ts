import "server-only";

import { env } from "~/env";

/**
 * Sends one email through Resend (resend.com, free up to 3,000 a month).
 * Needs RESEND_API_KEY; momo-smart.com must be a verified domain there.
 */
export const emailReady = () => !!env.RESEND_API_KEY;

export async function sendEmail(
  to: string,
  subject: string,
  text: string,
  html: string,
) {
  if (!env.RESEND_API_KEY)
    throw new Error("Email is not set up (RESEND_API_KEY).");
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.EMAIL_FROM ?? "Momo Smart <no-reply@momo-smart.com>",
      to: [to],
      subject,
      text,
      html,
    }),
  });
  if (!res.ok) {
    throw new Error(
      `Email not sent (${res.status}): ${(await res.text()).slice(0, 300)}`,
    );
  }
}
