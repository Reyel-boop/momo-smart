/**
 * Opens CampusShield Pro already signed in: a pass with the teacher's email,
 * good for 2 minutes, signed with CAMPUSSHIELD_SYNC_KEY (the same key
 * CampusShield uses to send scans). CampusShield checks it at /momo.html.
 */
import { createHmac } from "node:crypto";

import { env } from "~/env";
import { auth } from "~/server/auth";

const CAMPUSSHIELD = "https://campusshieldpro.onrender.com";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) return Response.redirect(new URL("/login", req.url));
  if (session.user.role !== "TEACHER" && session.user.role !== "ADMIN") return Response.redirect(new URL("/", req.url));
  const email = session.user.email?.toLowerCase();
  if (!env.CAMPUSSHIELD_SYNC_KEY || !email) return Response.redirect(`${CAMPUSSHIELD}/login.html`);

  const payload = Buffer.from(JSON.stringify({ email, exp: Date.now() + 2 * 60 * 1000 })).toString("base64url");
  const sig = createHmac("sha256", env.CAMPUSSHIELD_SYNC_KEY).update(payload).digest("base64url");
  return new Response(null, {
    status: 302,
    headers: {
      Location: `${CAMPUSSHIELD}/momo.html?pass=${payload}.${sig}`,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
