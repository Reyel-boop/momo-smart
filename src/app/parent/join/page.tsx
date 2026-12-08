import { type Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Wordmark } from "~/app/_components/brand";
import { auth } from "~/server/auth";
import { homeForRole } from "~/server/auth/home";
import { JoinForm } from "./join-form";

export const metadata: Metadata = { title: "Parent account · Momo Smart", robots: { index: false } };

export default async function ParentJoinPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const session = await auth();
  if (session?.user) redirect(homeForRole(session.user.role));
  const { code } = await searchParams;
  return (
    <main className="bg-canvas flex min-h-screen flex-col px-6 py-10">
      <Wordmark label="Learning Management" />
      <div className="flex flex-1 items-center justify-center py-10">
        <JoinForm code={code ?? ""} />
      </div>
      <p className="text-muted text-center text-sm">
        Already have an account?{" "}
        <Link href="/login" className="text-brand font-semibold hover:underline">
          Sign in
        </Link>
      </p>
    </main>
  );
}
