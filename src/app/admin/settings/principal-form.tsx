"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "~/trpc/react";

/** The principal's name and position, printed on every school form. */
export function PrincipalForm({
  name: n,
  title: t,
}: {
  name: string;
  title: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(n);
  const [title, setTitle] = useState(t);
  const save = api.admin.setPrincipal.useMutation({
    onSuccess: () => router.refresh(),
  });
  const input =
    "border-line bg-surface text-ink w-full rounded-xl border px-3 py-2 text-sm";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate({ name, title });
      }}
      className="border-line bg-surface shadow-card mx-auto max-w-3xl space-y-3 rounded-2xl border p-5"
    >
      <div>
        <h2 className="text-ink text-lg font-extrabold">✍️ Form signatory</h2>
        <p className="text-muted text-sm">
          Printed as &ldquo;Certified correct&rdquo; / &ldquo;Noted by&rdquo; on
          SF1, SF2, SF5, SF9 and SF10.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">
          Principal&apos;s name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Juan S. Dela Cruz"
            className={`${input} mt-1`}
          />
        </label>
        <label className="text-sm font-semibold">
          Position
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Principal I"
            className={`${input} mt-1`}
          />
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button
          disabled={save.isPending}
          className="bg-navy hover:bg-navy-deep rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {save.isPending ? "Saving…" : "Save"}
        </button>
        {save.isSuccess && (
          <span className="text-sm font-semibold text-emerald-700">✓ Saved</span>
        )}
        {save.error && (
          <span className="text-sm font-semibold text-rose-700">
            {save.error.message}
          </span>
        )}
      </div>
      {name && (
        <div className="mx-auto w-64 pt-2 text-center text-xs text-slate-800">
          <p className="text-left">Noted by:</p>
          <div className="border-b border-slate-600 pt-5 font-bold uppercase">
            {name}
          </div>
          <p>{title || "School Principal"}</p>
        </div>
      )}
    </form>
  );
}
