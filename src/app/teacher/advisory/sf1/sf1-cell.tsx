"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { LearnerInfo } from "~/lib/learner-info";
import { api } from "~/trpc/react";

const mdY = (d: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(d)
    ? `${d.slice(5, 7)}/${d.slice(8, 10)}/${d.slice(0, 4)}`
    : d;

/**
 * One SF1 box: type in it and it saves when you leave the box (or press
 * Enter). Prints as plain text.
 */
export function Sf1Cell({
  studentId,
  field,
  value: v,
  date = false,
  className = "",
}: {
  studentId: string;
  field: keyof LearnerInfo;
  value: string;
  date?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(v);
  const save = api.advisory.setLearnerField.useMutation({
    onSuccess: () => router.refresh(),
  });
  return (
    <>
      <input
        type={date ? "date" : "text"}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={() => {
          if (value.trim() !== v)
            save.mutate({ studentId, field, value: value.trim() });
        }}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        title={save.error?.message}
        className={`w-full min-w-[60px] bg-transparent px-0.5 outline-none focus:bg-white/10 print:hidden ${save.error ? "ring-1 ring-rose-400" : ""} ${save.isPending ? "opacity-60" : ""} ${className}`}
      />
      <span className={`hidden print:inline ${className}`}>
        {date ? mdY(value) : value}
      </span>
    </>
  );
}
