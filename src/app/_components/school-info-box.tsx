"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "~/trpc/react";

/**
 * A form's Region, Division or School ID box. Type in it; it saves for the
 * whole school when you leave the box.
 */
export function SchoolInfoBox({
  field,
  value: v,
  label,
  className = "",
}: {
  field: "region" | "division" | "depedId" | "district" | "address";
  value: string;
  label: string;
  className?: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(v);
  const save = api.advisory.setSchoolInfo.useMutation({
    onSuccess: () => router.refresh(),
  });
  return (
    <input
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => {
        if (value.trim() !== v) save.mutate({ field, value: value.trim() });
      }}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      placeholder={`Type ${label.toLowerCase()}`}
      aria-label={label}
      title={save.error?.message ?? "Type here. It saves for your school."}
      className={`w-full bg-transparent text-center outline-none placeholder:text-slate-400 print:placeholder:text-transparent ${className}`}
    />
  );
}
