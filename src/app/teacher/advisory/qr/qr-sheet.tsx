"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";

type Learner = { id: string; name: string; lrn: string; code: string };

/** Only the cards are printed: A4/letter, 3 across, cut along the dashes. */
const PRINT_CSS = `@media print {
  body * { visibility: hidden !important; }
  #qr-sheet, #qr-sheet * { visibility: visible !important; }
  #qr-sheet { position: absolute; left: 0; top: 0; width: 100%; }
  .qr-card { break-inside: avoid; }
  @page { margin: 8mm; }
}`;

export function QrSheet({ section, learners }: { section: string; learners: Learner[] }) {
  const [images, setImages] = useState<Record<string, string>>({});
  const [size, setSize] = useState<"small" | "large">("small");

  useEffect(() => {
    let cancelled = false;
    void Promise.all(
      learners.map(async (l) => [l.id, await QRCode.toDataURL(l.code, { width: 320, margin: 1, errorCorrectionLevel: "M" })] as const),
    ).then((pairs) => {
      if (!cancelled) setImages(Object.fromEntries(pairs));
    });
    return () => {
      cancelled = true;
    };
  }, [learners]);

  const ready = Object.keys(images).length === learners.length;
  const cols = size === "small" ? "grid-cols-3 sm:grid-cols-4" : "grid-cols-2 sm:grid-cols-3";

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />
      <div className="border-line bg-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 print:hidden">
        <div>
          <p className="text-ink font-extrabold">Attendance QR codes · {section}</p>
          <p className="text-muted text-sm">
            {learners.length} learners. Print, cut along the dashed lines, and give each learner their card (it fits an ID holder). The same QR is on each learner&apos;s My QR page.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={size}
            onChange={(e) => setSize(e.target.value as "small" | "large")}
            className="border-line bg-canvas text-ink rounded-lg border px-2 py-2 text-sm font-semibold"
          >
            <option value="small">ID size (12 per page)</option>
            <option value="large">Large (6–9 per page)</option>
          </select>
          <button
            type="button"
            disabled={!ready || learners.length === 0}
            onClick={() => window.print()}
            className="bg-navy hover:bg-navy-deep rounded-xl px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50"
          >
            {ready ? "🖨️ Print" : "Making codes…"}
          </button>
        </div>
      </div>

      {learners.length === 0 ? (
        <p className="text-muted text-sm">No learners in this section yet.</p>
      ) : (
        <div id="qr-sheet" className={`grid ${cols} gap-0 bg-white`}>
          {learners.map((l) => (
            <div key={l.id} className="qr-card border border-dashed border-slate-400 p-3 text-center text-slate-900">
              <p className="text-[9px] font-bold tracking-wide text-slate-500 uppercase">Momo Smart · Attendance</p>
              <div className="mx-auto mt-1 aspect-square w-full max-w-[150px]">
                {images[l.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={images[l.id]} alt={`QR of ${l.name}`} className="h-full w-full" />
                ) : (
                  <div className="h-full w-full animate-pulse rounded bg-slate-100" />
                )}
              </div>
              <p className="mt-1 text-[12px] leading-tight font-extrabold">{l.name}</p>
              <p className="text-[10px] text-slate-600">LRN {l.lrn}</p>
              <p className="text-[10px] text-slate-600">{section}</p>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
