"use client";

import { useRouter } from "next/navigation";

/** Pick the term (1–3) or the Grade sheet. */
export function TermSelect({
  value,
  options,
}: {
  value: string;
  options: Array<{ href: string; label: string; disabled?: boolean }>;
}) {
  const router = useRouter();
  return (
    <select
      value={value}
      onChange={(e) => router.push(e.target.value, { scroll: false })}
      aria-label="Term"
      className="border-line bg-navy rounded-lg border px-3 py-1.5 font-semibold text-white"
    >
      {options.map((o) => (
        <option
          key={o.href}
          value={o.href}
          disabled={o.disabled}
          className="bg-white text-slate-900"
        >
          {o.label}
        </option>
      ))}
    </select>
  );
}
