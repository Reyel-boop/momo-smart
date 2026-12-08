"use client";

import { useActionState } from "react";

import { AlertIcon } from "~/app/_components/icons";
import { joinAsParent, type JoinState } from "./actions";

const field =
  "border-line bg-surface text-ink placeholder:text-muted/70 focus:border-brand focus:ring-brand/12 w-full rounded-xl border px-4 py-3 text-[15px] transition outline-none focus:ring-4";

export function JoinForm({ code }: { code: string }) {
  const [state, action, pending] = useActionState<JoinState, FormData>(joinAsParent, { error: null });
  const v = state.values;
  return (
    <form action={action} className="w-full max-w-md space-y-4">
      <div>
        <h1 className="text-ink text-3xl font-extrabold tracking-tight">Parent account</h1>
        <p className="text-muted mt-2 text-[15px]">
          See your child&apos;s grades, attendance and missing work. You need the <b>parent code</b> from your
          child&apos;s class adviser.
        </p>
      </div>
      {state.error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          <AlertIcon className="mt-px size-4 shrink-0" />
          {state.error}
        </p>
      )}
      <label className="text-ink block text-sm font-semibold">
        Parent code
        <input name="code" required defaultValue={v?.code ?? code} placeholder="e.g. K7MP-Q2RX" autoCapitalize="characters" className={`${field} mt-1.5 text-center text-lg font-bold tracking-widest uppercase`} />
      </label>
      <label className="text-ink block text-sm font-semibold">
        Your full name
        <input name="name" required defaultValue={v?.name} placeholder="e.g. Maria Santos" className={`${field} mt-1.5`} />
      </label>
      <label className="text-ink block text-sm font-semibold">
        Your email
        <input name="email" type="email" required defaultValue={v?.email} autoComplete="email" placeholder="you@gmail.com" className={`${field} mt-1.5`} />
      </label>
      <label className="text-ink block text-sm font-semibold">
        Choose a password
        <input name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" className={`${field} mt-1.5`} />
      </label>
      <button type="submit" disabled={pending} className="bg-navy hover:bg-navy-deep w-full rounded-xl px-4 py-3.5 text-[15px] font-semibold text-white transition disabled:opacity-70">
        {pending ? "Creating your account…" : "Create parent account"}
      </button>
    </form>
  );
}
