"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "~/trpc/react";

/** The class's game-star goal: this many stars = a full Performance Task score. */
export function StarGoal({
  sectionId,
  goal,
}: {
  sectionId: string;
  goal: number;
}) {
  const router = useRouter();
  const [value, setValue] = useState(String(goal));
  const save = api.grading.setGameStarGoal.useMutation({
    onSuccess: () => router.refresh(),
  });
  const n = Number(value);
  const valid = Number.isInteger(n) && n >= 1 && n <= 5000;
  return (
    <form
      className="flex flex-wrap items-center gap-2 text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && n !== goal) save.mutate({ sectionId, goal: n });
      }}
    >
      <label htmlFor="star-goal" className="text-muted font-semibold">
        Game stars for 100%
      </label>
      <input
        id="star-goal"
        type="number"
        min={1}
        max={5000}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="border-line bg-surface text-ink w-20 rounded-lg border px-2 py-1.5 text-sm font-bold"
      />
      <button
        type="submit"
        disabled={!valid || n === goal || save.isPending}
        className="bg-navy hover:bg-navy-deep rounded-lg px-3 py-1.5 text-xs font-bold text-white transition disabled:opacity-40"
      >
        {save.isPending ? "Saving…" : "Save"}
      </button>
      {save.error && (
        <span className="text-xs text-rose-600">{save.error.message}</span>
      )}
    </form>
  );
}
