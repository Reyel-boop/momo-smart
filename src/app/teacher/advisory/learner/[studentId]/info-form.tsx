"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { INFO_FIELDS, type LearnerInfo } from "~/lib/learner-info";
import { api } from "~/trpc/react";

/** The learner's SF1 / SF10 details: filled from the SF1 upload, editable here. */
export function LearnerInfoForm({ studentId }: { studentId: string }) {
  const data = api.advisory.learnerInfo.useQuery({ studentId });
  const save = api.advisory.saveLearnerInfo.useMutation();
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState<LearnerInfo>({});
  useEffect(() => {
    if (data.data) setInfo(data.data);
  }, [data.data]);
  const filled = INFO_FIELDS.filter((f) => info[f.key]).length;
  const groups = [...new Set(INFO_FIELDS.map((f) => f.group))];

  return (
    <section className="border-line bg-surface shadow-card rounded-2xl border p-5 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-ink text-lg font-extrabold">📝 Learner information (SF1 / SF10)</h2>
          <p className="text-muted text-sm">
            {filled} of {INFO_FIELDS.length} filled. Uploading the class&apos;s SF1 from LIS fills most of these.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/teacher/advisory/learner/${studentId}/sf10`}
            className="border-line text-ink hover:bg-canvas rounded-xl border px-4 py-2 text-sm font-bold"
          >
            📄 SF10
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="bg-navy hover:bg-navy-deep rounded-xl px-4 py-2 text-sm font-bold text-white"
          >
            {open ? "Close" : "Edit details"}
          </button>
        </div>
      </div>
      {open && (
        <form
          className="mt-4 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate({ studentId, info });
          }}
        >
          {groups.map((g) => (
            <fieldset key={g}>
              <legend className="text-muted text-xs font-bold tracking-wide uppercase">{g}</legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {INFO_FIELDS.filter((f) => f.group === g).map((f) => (
                  <label key={f.key} className="text-ink text-sm font-semibold">
                    {f.label}
                    <input
                      type={f.type ?? "text"}
                      value={info[f.key] ?? ""}
                      onChange={(e) => setInfo((v) => ({ ...v, [f.key]: e.target.value }))}
                      className="border-line bg-canvas text-ink mt-1 block w-full rounded-lg border px-3 py-2 text-sm font-normal"
                    />
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <div className="flex items-center gap-3">
            <button type="submit" disabled={save.isPending} className="bg-brand rounded-xl px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">
              {save.isPending ? "Saving…" : "Save details"}
            </button>
            {save.isSuccess && <span className="text-sm font-semibold text-emerald-700">Saved.</span>}
            {save.error && <span className="text-sm text-rose-600">{save.error.message}</span>}
          </div>
        </form>
      )}
    </section>
  );
}
