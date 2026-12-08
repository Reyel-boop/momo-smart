import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  /**
   * Specify your server-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars.
   */
  server: {
    AUTH_SECRET:
      process.env.NODE_ENV === "production"
        ? z.string()
        : z.string().optional(),
    DATABASE_URL: z.string().url(),
    /**
     * Turns on the public demo: one-click sign-in from /demo, the in-app demo
     * banner and the scheduled reset route. Only enable on a dedicated demo
     * database — a reset wipes every user.
     */
    DEMO_MODE: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    /** Bearer token the demo reset route requires. */
    CRON_SECRET: z.string().optional(),
    /** Shared with the School Hub, which asks for each day's email reminders. */
    REMINDER_SECRET: z.string().min(32).optional(),
    /** The Android app's package name on Google Play, e.g. "com.momosmart.app". */
    ANDROID_PACKAGE_NAME: z.string().optional(),
    /** Its signing key's SHA-256 fingerprint(s), comma-separated (Play Console → App integrity). */
    ANDROID_SHA256_FINGERPRINTS: z.string().optional(),
    /** Where people write about privacy or deleting their account. */
    SUPPORT_EMAIL: z.string().email().optional(),
    /** Claude reads uploaded CB-NAT reviewers (Admin/Teacher → CB-NAT Review). */
    ANTHROPIC_API_KEY: z.string().optional(),
    /** Resend (resend.com) key for the "Forgot password" code emails. */
    RESEND_API_KEY: z.string().optional(),
    /** Who those emails come from, e.g. "Momo Smart <no-reply@momo-smart.com>". */
    EMAIL_FROM: z.string().optional(),
    /** Shared with CampusShield Pro, which sends each QR scan to Momo. */
    CAMPUSSHIELD_SYNC_KEY: z.string().min(32).optional(),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
  },

  /**
   * Specify your client-side environment variables schema here. This way you can ensure the app
   * isn't built with invalid env vars. To expose them to the client, prefix them with
   * `NEXT_PUBLIC_`.
   */
  client: {
    // NEXT_PUBLIC_CLIENTVAR: z.string(),
  },

  /**
   * You can't destruct `process.env` as a regular object in the Next.js edge runtimes (e.g.
   * middlewares) or client-side so we need to destruct manually.
   */
  runtimeEnv: {
    AUTH_SECRET: process.env.AUTH_SECRET,
    DATABASE_URL: process.env.DATABASE_URL,
    DEMO_MODE: process.env.DEMO_MODE,
    CRON_SECRET: process.env.CRON_SECRET,
    REMINDER_SECRET: process.env.REMINDER_SECRET,
    ANDROID_PACKAGE_NAME: process.env.ANDROID_PACKAGE_NAME,
    ANDROID_SHA256_FINGERPRINTS: process.env.ANDROID_SHA256_FINGERPRINTS,
    SUPPORT_EMAIL: process.env.SUPPORT_EMAIL,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    CAMPUSSHIELD_SYNC_KEY: process.env.CAMPUSSHIELD_SYNC_KEY,
    NODE_ENV: process.env.NODE_ENV,
  },
  /**
   * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially
   * useful for Docker builds.
   */
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  /**
   * Makes it so that empty strings are treated as undefined. `SOME_VAR: z.string()` and
   * `SOME_VAR=''` will throw an error.
   */
  emptyStringAsUndefined: true,
});
