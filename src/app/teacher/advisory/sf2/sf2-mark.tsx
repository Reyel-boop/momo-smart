"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "~/trpc/react";

const cell = "border border-slate-500 px-0.5 py-0.5 text-center";
/** Each click moves to the next mark: present → absent → late → present. */
const NEXT: Record<string, "PRESENT" | "ABSENT" | "TARDY"> = {
  PRESENT: "ABSENT",
  ABSENT: "TARDY",
  EXCUSED: "TARDY",
  TARDY: "PRESENT",
};

/**
 * One day of one learner on SF2: blank present, x absent, upper half shaded
 * late. Click to change it; it saves by itself.
 */
export function Sf2Mark({
  studentId,
  date,
  status: s,
  school,
  future,
}: {
  studentId: string;
  date: string;
  status: string | undefined;
  school: boolean;
  future: boolean;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(s);
  const mark = api.advisory.mark.useMutation({
    onSuccess: () => router.refresh(),
    onError: () => setStatus(s),
  });
  const shown = status ?? (school ? "PRESENT" : undefined);
  const late = shown === "TARDY";
  const absent = shown === "ABSENT" || shown === "EXCUSED";
  return (
    <td
      className={`${cell} p-0 ${!school && !status ? "bg-slate-200" : ""}`}
      style={
        late
          ? {
              background:
                "linear-gradient(to bottom, #334155 50%, transparent 50%)",
            }
          : undefined
      }
      title={late ? "Late" : undefined}
    >
      <button
        type="button"
        disabled={future || mark.isPending}
        aria-label={`${date}: ${absent ? "absent" : late ? "late" : "present"}. Click to change.`}
        onClick={() => {
          const next = NEXT[shown ?? "PRESENT"] ?? "ABSENT";
          setStatus(next);
          mark.mutate({ studentId, date, status: next });
        }}
        className="block h-full min-h-[14px] w-full font-bold hover:bg-white/15 disabled:cursor-default print:hover:bg-transparent"
      >
        {absent ? "x" : ""}
      </button>
    </td>
  );
}
