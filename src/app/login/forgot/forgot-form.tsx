"use client";

import { useId, useState, useTransition } from "react";

import { AlertIcon } from "~/app/_components/icons";
import { resetPassword, sendResetCode } from "./actions";

const field =
  "border-line bg-surface text-ink placeholder:text-muted/70 focus:border-brand focus:ring-brand/12 w-full rounded-xl border px-4 py-3 text-[15px] transition outline-none focus:ring-4";
const button =
  "bg-navy hover:bg-navy-deep flex w-full items-center justify-center rounded-xl px-4 py-3.5 text-[15px] font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-70";

export function ForgotForm() {
  const id = useId();
  const [step, setStep] = useState<"ask" | "code" | "done">("ask");
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const send = () =>
    start(async () => {
      setError(null);
      const r = await sendResetCode(identifier);
      if (!r.ok) return setError(r.error ?? "Please try again.");
      setStep("code");
      setNote(
        "If that account has an email, we sent a 6-digit code to it. Check your inbox and spam folder. It works for 15 minutes.",
      );
    });

  if (step === "done") {
    return (
      <div className="w-full max-w-md text-center">
        <h1 className="text-ink text-3xl font-extrabold tracking-tight">Password changed</h1>
        <p className="text-muted mt-2 text-[15px]">You can now sign in with your new password.</p>
        <a href="/login" className={`${button} mt-6`}>
          Go to sign in
        </a>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md">
      <h1 className="text-ink text-3xl font-extrabold tracking-tight">Forgot your password?</h1>
      <p className="text-muted mt-2 text-[15px]">
        {step === "ask"
          ? "Enter your email or LRN and we'll email you a code to set a new password."
          : "Enter the code from the email and choose a new password."}
      </p>

      {error && (
        <p
          role="alert"
          className="mt-6 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          <AlertIcon className="mt-px size-4 shrink-0" />
          {error}
        </p>
      )}
      {note && step === "code" && !error && (
        <p className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {note}
        </p>
      )}

      {step === "ask" ? (
        <form
          className="mt-6 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <div>
            <label htmlFor={`${id}-who`} className="text-ink mb-1.5 block text-sm font-semibold">
              Email or LRN
            </label>
            <input
              id={`${id}-who`}
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@yourschool.edu.ph or your 12-digit LRN"
              className={field}
            />
          </div>
          <button type="submit" disabled={pending} className={button}>
            {pending ? "Sending…" : "Send me a code"}
          </button>
          <p className="text-muted text-center text-xs">
            No email on your account? Ask your teacher or the school admin to reset your password.
          </p>
        </form>
      ) : (
        <form
          className="mt-6 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            if (password !== confirm) return setError("The new passwords don't match.");
            start(async () => {
              const r = await resetPassword({ identifier, code, password });
              if (r.ok) setStep("done");
              else setError(r.error ?? "Please try again.");
            });
          }}
        >
          <div>
            <label htmlFor={`${id}-code`} className="text-ink mb-1.5 block text-sm font-semibold">
              6-digit code
            </label>
            <input
              id={`${id}-code`}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className={`${field} text-center text-xl font-bold tracking-[0.4em]`}
            />
          </div>
          <div>
            <div className="mb-1.5 flex items-baseline justify-between">
              <label htmlFor={`${id}-pw`} className="text-ink text-sm font-semibold">
                New password
              </label>
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                className="text-brand text-xs font-semibold hover:underline"
              >
                {show ? "Hide" : "Show"}
              </button>
            </div>
            <input
              id={`${id}-pw`}
              type={show ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className={field}
            />
          </div>
          <div>
            <label htmlFor={`${id}-pw2`} className="text-ink mb-1.5 block text-sm font-semibold">
              Type it again
            </label>
            <input
              id={`${id}-pw2`}
              type={show ? "text" : "password"}
              autoComplete="new-password"
              minLength={8}
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={field}
            />
          </div>
          <button type="submit" disabled={pending} className={button}>
            {pending ? "Saving…" : "Set new password"}
          </button>
          <div className="flex justify-between text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setStep("ask");
                setError(null);
                setCode("");
              }}
              className="text-muted hover:text-ink"
            >
              ← Use a different email or LRN
            </button>
            <button type="button" disabled={pending} onClick={send} className="text-brand hover:underline disabled:opacity-50">
              Send a new code
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
