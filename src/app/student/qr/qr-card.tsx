"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

export function QrCard({
  code,
  name,
  lrn,
  section,
}: {
  code: string;
  name: string;
  lrn: string;
  section: string | null;
}) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    void QRCode.toDataURL(code, { width: 560, margin: 2, errorCorrectionLevel: "M" }).then(setSrc);
  }, [code]);

  return (
    <div className="border-line bg-surface shadow-card rounded-2xl border p-6 text-center print:border-0 print:shadow-none">
      <div className="mx-auto aspect-square w-full max-w-[280px] rounded-xl bg-white p-2">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={`Attendance QR of ${name}`} className="h-full w-full" />
        ) : (
          <div className="bg-canvas h-full w-full animate-pulse rounded-lg" />
        )}
      </div>
      <p className="text-ink mt-4 text-xl font-extrabold">{name}</p>
      <p className="text-muted text-sm">LRN {lrn}</p>
      {section && <p className="text-muted text-sm">{section}</p>}
      <p className="text-muted mt-4 text-xs">
        Tip: turn your screen brightness up so it scans quickly. You can also{" "}
        <button type="button" onClick={() => window.print()} className="text-brand font-semibold hover:underline">
          print it
        </button>{" "}
        and keep it in your ID holder.
      </p>
    </div>
  );
}
