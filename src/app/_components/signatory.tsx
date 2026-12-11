"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "~/trpc/react";

/**
 * A school-form signature: the name in bold capitals over the line, the
 * position under it (e.g. "JUAN S. DELA CRUZ" / "Principal I"). Click to
 * change either; it saves for the whole school when you leave the box.
 */
export function Signatory({
  name: n,
  title: t,
  className = "",
}: {
  name: string;
  title: string;
  className?: string;
}) {
  const router = useRouter();
  const [name, setName] = useState(n);
  const [title, setTitle] = useState(t);
  const save = api.advisory.setSignatory.useMutation({
    onSuccess: () => router.refresh(),
  });
  const commit = () => {
    if (name.trim() === n && title.trim() === t) return;
    save.mutate({ name: name.trim(), title: title.trim() });
  };
  const box =
    "w-full bg-transparent text-center outline-none hover:bg-amber-50 focus:bg-amber-50 print:hover:bg-transparent";
  return (
    <div className={`text-center ${className}`}>
      <input
        value={name}
        onChange={(e) => setName(e.target.value.toUpperCase())}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        placeholder="Type principal's name"
        aria-label="Principal's name"
        className={`${box} mt-4 border-b border-slate-600 font-bold placeholder:font-normal placeholder:text-slate-400 print:placeholder:text-transparent`}
      />
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        placeholder="Position (e.g. Principal I)"
        aria-label="Principal's position"
        className={`${box} placeholder:text-slate-400 print:placeholder:text-transparent`}
      />
      {save.isPending && (
        <p className="text-[8px] text-slate-500 print:hidden">Saving…</p>
      )}
      {save.error && (
        <p className="text-[8px] text-rose-700 print:hidden">
          {save.error.message}
        </p>
      )}
    </div>
  );
}
