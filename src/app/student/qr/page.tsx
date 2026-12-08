import { type Metadata } from "next";

import { PageHeader } from "~/app/_components/page-header";
import { api } from "~/trpc/server";
import { QrCard } from "./qr-card";

export const metadata: Metadata = { title: "My QR · Momo Smart" };
export const dynamic = "force-dynamic";

/** The learner's attendance QR, scanned by the class adviser each morning. */
export default async function MyQrPage() {
  const me = await api.advisory.myQr();
  return (
    <div className="mx-auto max-w-md space-y-6">
      <PageHeader
        title="My QR"
        subtitle="Show this to your class adviser when you arrive. It marks you present for the day. Keep it to yourself: don't share a screenshot of it."
      />
      <QrCard code={me.code} name={me.name} lrn={me.lrn} section={me.section} />
    </div>
  );
}
