"use client";

import { api } from "~/trpc/react";

/** Open or close the course Exam, one button per section. */
export function ExamSwitch({
  sections,
}: {
  sections: { id: string; code: string }[];
}) {
  const utils = api.useUtils();
  const sectionIds = sections.map((s) => s.id);
  const status = api.assessment.examStatus.useQuery({ sectionIds });
  const toggle = api.assessment.setExamOpen.useMutation({
    onSuccess: () => utils.assessment.examStatus.invalidate(),
  });

  if (status.isLoading) {
    return <p className="mt-3 text-xs text-white/70">Loading the Exam…</p>;
  }
  if (status.error) {
    return <p className="mt-3 text-xs text-rose-100">{status.error.message}</p>;
  }

  return (
    <div className="mt-3 space-y-2">
      {sections.map((section) => {
        const row = status.data?.find((s) => s.sectionId === section.id);
        if (!row) return null;
        const busy =
          toggle.isPending && toggle.variables?.sectionId === section.id;
        return (
          <div
            key={section.id}
            className="flex flex-wrap items-center gap-3 rounded-xl bg-white/10 px-3 py-2"
          >
            <span className="text-sm font-bold">{section.code}</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-black ${
                row.open
                  ? "bg-emerald-400 text-emerald-950"
                  : "bg-white/20 text-white"
              }`}
            >
              {row.open ? "Exam OPEN" : "Exam closed"}
            </span>
            <span className="text-xs text-white/80">
              {row.finished} finished
              {row.taking > 0 ? ` · ${row.taking} taking it now` : ""}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (
                  !row.open ||
                  window.confirm(
                    `Close the Exam for ${section.code}? Students who already started can still finish.`,
                  )
                ) {
                  toggle.mutate({ sectionId: section.id, open: !row.open });
                }
              }}
              className={`ml-auto rounded-xl px-4 py-1.5 text-sm font-black shadow disabled:opacity-50 ${
                row.open
                  ? "bg-white/90 text-rose-700 hover:bg-white"
                  : "bg-white text-indigo-700 hover:bg-white/90"
              }`}
            >
              {busy ? "Saving…" : row.open ? "Close the Exam" : "Open the Exam"}
            </button>
          </div>
        );
      })}
      {toggle.error && (
        <p className="text-xs text-rose-100">{toggle.error.message}</p>
      )}
    </div>
  );
}
