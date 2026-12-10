"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "~/trpc/react";

const select =
  "border-line bg-canvas text-ink rounded-lg border px-2 py-1.5 text-sm disabled:opacity-50";

/** Who teaches a class, and which term it covers (teachers switch sections each term). */
export function ClassAssign({
  sectionId,
  teacherId,
  gradingTerm,
  teachers,
}: {
  sectionId: string;
  teacherId: string;
  gradingTerm: number | null;
  teachers: Array<{ id: string; label: string }>;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const update = api.admin.updateClass.useMutation({
    onSuccess: () => {
      setError(null);
      router.refresh();
    },
    onError: (e) => setError(e.message),
  });
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-2">
        <select
          aria-label="Teacher"
          defaultValue={teacherId}
          disabled={update.isPending}
          onChange={(e) =>
            update.mutate({ sectionId, teacherId: e.target.value })
          }
          className={select}
        >
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Term"
          defaultValue={gradingTerm ?? ""}
          disabled={update.isPending}
          onChange={(e) =>
            update.mutate({
              sectionId,
              gradingTerm: e.target.value ? Number(e.target.value) : null,
            })
          }
          className={select}
        >
          <option value="">All terms</option>
          <option value="1">Term 1 only</option>
          <option value="2">Term 2 only</option>
          <option value="3">Term 3 only</option>
        </select>
      </div>
      {error && <p className="text-xs font-semibold text-rose-700">{error}</p>}
    </div>
  );
}
