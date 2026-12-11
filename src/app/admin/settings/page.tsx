import { type Metadata } from "next";

import { SettingsView } from "~/app/_components/settings/settings-view";
import { api } from "~/trpc/server";
import { PrincipalForm } from "./principal-form";

export const metadata: Metadata = { title: "Settings · Momo Smart" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const p = await api.admin.principal();
  return (
    <div className="space-y-6">
      <PrincipalForm
        name={p.principalName ?? ""}
        title={p.principalTitle ?? ""}
      />
      <SettingsView />
    </div>
  );
}
