import { type Metadata } from "next";
import Link from "next/link";

import { Wordmark } from "~/app/_components/brand";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = {
  title: "Forgot password · Momo Smart",
  robots: { index: false },
};

export default function ForgotPasswordPage() {
  return (
    <main className="bg-canvas flex min-h-screen flex-col px-6 py-10 sm:px-10">
      <Wordmark label="Learning Management" />
      <div className="flex flex-1 items-center justify-center py-10">
        <ForgotForm />
      </div>
      <p className="text-muted text-center text-sm">
        <Link href="/login" className="text-brand font-semibold hover:underline">
          ← Back to sign in
        </Link>
      </p>
    </main>
  );
}
