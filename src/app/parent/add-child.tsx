"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "~/trpc/react";

export function AddChild() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const add = api.parent.addChild.useMutation({
    onSuccess: () => {
      setCode("");
      router.refresh();
    },
  });
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (code.trim()) add.mutate({ code });
      }}
    >
      <input
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Parent code, e.g. K7MP-Q2RX"
        className="border-line bg-canvas text-ink w-56 rounded-lg border px-3 py-2 text-sm font-bold tracking-wider uppercase"
      />
      <button type="submit" disabled={add.isPending || !code.trim()} className="bg-navy rounded-lg px-4 py-2 text-sm font-bold text-white disabled:opacity-40">
        {add.isPending ? "Adding…" : "Add"}
      </button>
      {add.error && <p className="w-full text-sm text-rose-600">{add.error.message}</p>}
      {add.isSuccess && <p className="w-full text-sm font-semibold text-emerald-700">Added {add.data.name}.</p>}
    </form>
  );
}
