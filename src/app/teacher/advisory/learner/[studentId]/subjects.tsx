"use client";

import { api } from "~/trpc/react";

/** Tick the subject classes this advisee belongs to. Saves on each tap. */
export function LearnerSubjects({ studentId }: { studentId: string }) {
  const utils = api.useUtils();
  const data = api.advisory.learnerClasses.useQuery({ studentId });
  const set = api.advisory.setLearnerClass.useMutation({
    onSuccess: () => void utils.advisory.learnerClasses.invalidate({ studentId }),
  });
  const classes = data.data?.classes ?? [];
  const grade = data.data?.gradeLevel;
  const mine = classes.filter((c) => c.enrolled).length;
  const groups = new Map<string, typeof classes>();
  for (const c of classes) {
    const key = c.grade === grade ? `Grade ${grade} subjects` : c.grade ? `Grade ${c.grade}` : "Other classes";
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }

  return (
    <section className="border-line bg-surface shadow-card rounded-2xl border p-5 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-ink text-lg font-extrabold">📚 Subjects</h2>
        <span className="text-muted text-sm font-semibold">{mine} subject{mine === 1 ? "" : "s"}</span>
      </div>
      <p className="text-muted mt-1 text-sm">
        Tick each subject class this learner belongs to. It saves right away. Their grades, report card and class records
        use these.
      </p>
      {data.isLoading ? (
        <p className="text-muted mt-3 text-sm">Loading…</p>
      ) : classes.length === 0 ? (
        <p className="text-muted mt-3 text-sm">No classes yet this school year. Teachers or the admin add classes first.</p>
      ) : (
        [...groups.entries()].map(([label, list]) => (
          <div key={label} className="mt-4">
            <p className="text-muted text-xs font-bold tracking-wide uppercase">{label}</p>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {list.map((c) => (
                <li key={c.id}>
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 px-3 py-2.5 transition ${
                      c.enrolled ? "border-brand bg-brand-soft" : "border-line hover:border-brand/40"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={c.enrolled}
                      disabled={set.isPending}
                      onChange={(e) => set.mutate({ studentId, sectionId: c.id, enrolled: e.target.checked })}
                      className="mt-0.5 size-5"
                    />
                    <span className="min-w-0">
                      <span className="text-ink block text-sm font-bold">{c.subject}</span>
                      <span className="text-muted block text-xs">
                        Section {c.section}
                        {c.teacher ? ` · ${c.teacher}` : ""}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
      {set.error && <p className="mt-2 text-sm text-rose-600">{set.error.message}</p>}
    </section>
  );
}
