"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { LogoMark } from "./brand";
import { MomoDog3D } from "./momo-dog-3d";

type Choice = { label: string; href: string; main?: boolean };

/**
 * Momo the AI-Companion on the home page, in AskReyel's style: Momo (the 3D
 * golden retriever, breathing), a name tag, a speech bubble that types out
 * the greeting while Momo nods, and big choice buttons. Momo barks when the
 * greeting is done and whenever someone taps him.
 */
export function MomoCompanion({
  greeting = "Hi! How can I help you?",
  choices,
}: {
  greeting?: string;
  choices: Choice[];
}) {
  const [typed, setTyped] = useState("");
  const done = typed.length >= greeting.length;
  const [bark, setBark] = useState(0);
  const [woof, setWoof] = useState(false);

  const doBark = () => {
    setBark((n) => n + 1);
    setWoof(true);
    window.setTimeout(() => setWoof(false), 1200);
  };

  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(doBark, 400);
    return () => window.clearTimeout(t);
  }, [done]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(greeting);
      return;
    }
    let i = 0;
    setTyped("");
    const start = window.setTimeout(function step() {
      i++;
      setTyped(greeting.slice(0, i));
      if (i < greeting.length) timer = window.setTimeout(step, 55);
    }, 700);
    let timer = start;
    return () => window.clearTimeout(timer);
  }, [greeting]);

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative w-full max-w-md self-start sm:self-auto">
        <span className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-3.5 py-1.5 text-sm font-bold text-white">
          <i className="size-2 rounded-full bg-green-500 shadow-[0_0_0_3px_rgba(34,197,94,0.25)]" />
          Momo · AI-Companion
        </span>
        <div
          aria-live="polite"
          className="relative mt-3 min-h-[3.4em] rounded-[1.6rem] border-[3px] border-slate-900 bg-white px-6 py-5 text-2xl leading-snug font-extrabold text-slate-900 shadow-[0_10px_0_#0f172a] sm:text-3xl"
        >
          {typed}
          <span className="ml-1 inline-block h-[1em] w-[0.12em] animate-pulse bg-slate-900 align-[-0.12em]" />
          {/* The bubble's tail, pointing down at Momo. */}
          <span className="absolute -bottom-[1.05rem] left-1/2 size-7 -translate-x-1/2 rotate-[-45deg] border-b-[3px] border-l-[3px] border-slate-900 bg-white" />
        </div>
      </div>

      <button
        type="button"
        onClick={doBark}
        aria-label="Pet Momo"
        className="relative -mt-2 aspect-square w-[min(90vw,440px)] cursor-pointer"
      >
        <MomoDog3D
          hd
          full
          size={440}
          talking={!done}
          bark={bark}
          fallback={<LogoMark className="size-full" />}
        />
        <span
          aria-hidden
          className={`pointer-events-none absolute top-[12%] right-[4%] rotate-6 rounded-full border-2 border-slate-900 bg-[#f5b301] px-3 py-1 text-lg font-extrabold text-slate-900 shadow-[0_3px_0_#0f172a] transition duration-200 ${
            woof ? "scale-100 opacity-100" : "scale-75 opacity-0"
          }`}
        >
          Woof! Woof!
        </span>
      </button>

      <div
        className={`flex flex-wrap justify-center gap-3 transition duration-500 ${done ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`}
      >
        {choices.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className={`rounded-full border-2 border-slate-900 px-5 py-2.5 text-base font-bold text-slate-900 shadow-[0_4px_0_#0f172a] transition hover:-translate-y-0.5 active:translate-y-0.5 active:shadow-[0_2px_0_#0f172a] ${
              c.main ? "bg-[#f5b301]" : "bg-white"
            }`}
          >
            {c.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
