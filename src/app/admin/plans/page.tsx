import { type Metadata } from "next";
import { redirect } from "next/navigation";

import { PageHeader } from "~/app/_components/page-header";
import { auth } from "~/server/auth";
import { api } from "~/trpc/server";
import { PlansManager } from "./plans-manager";

export const metadata: Metadata = { title: "Plans · Momo Smart" };
export const dynamic = "force-dynamic";

/** The owner's list of teachers and their plans. */
export default async function PlansPage() {
  const session = await auth();
  if (!session?.user.isOwner) redirect("/admin");
  const rows = await api.plan.list();
  return (
    <div className="mx-auto max-w-[1200px] space-y-6">
      <PageHeader
        title="Plans"
        subtitle="When a teacher pays (GCash, Maya or bank), pick their plan and end date here. Free = 1 class. Early users keep everything free."
      />
      <PlansManager rows={rows} />
    </div>
  );
}
