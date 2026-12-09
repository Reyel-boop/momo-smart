"use client";

import { useRouter } from "next/navigation";

import { api } from "~/trpc/react";

/**
 * Where this class's grades come from: Momo's online courses (Unit
 * Questions, Reviewer, Exam, games, plus the teacher's own columns), or only
 * the grades the teacher types in.
 */
export function SourceToggle({
  sectionId,
  source,
}: {
  sectionId: string;
  source: "ONLINE" | "MANUAL";
}) {
  const router = useRouter();
  const set = api.grading.setGradeSource.useMutation({
    onSuccess: () => router.refresh(),
  });
  const options = [
    { id: "ONLINE", label: "🌐 Get from online courses" },
    { id: "MANUAL", label: "✍️ Input grades manually" },
  ] as const;
  return (
    <div
      role="radiogroup"
      aria-label="Where grades come from"
      className="bg-canvas inline-flex rounded-xl p-1"
    >
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={source === o.id}
          disabled={set.isPending}
          onClick={() => {
            if (o.id === source) return;
            if (
              o.id === "MANUAL" &&
              !confirm(
                "Use only the grades you type in? Momo's online course scores (Unit Questions, Reviewer, Exam, games) won't count for this class while it's on manual. Nothing is deleted: when you switch back to online courses, every grade you typed is still there and counts together with Momo's.",
              )
            )
              return;
            set.mutate({ sectionId, source: o.id });
          }}
          className={`rounded-lg px-4 py-2 text-sm font-bold transition disabled:opacity-60 ${
            source === o.id
              ? "bg-navy text-white shadow"
              : "text-ink hover:bg-white"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
