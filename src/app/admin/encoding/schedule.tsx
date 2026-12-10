"use client";

import { useState } from "react";

import { api } from "~/trpc/react";

/** "YYYY-MM-DDTHH:mm" in the browser's time, for datetime-local inputs. */
const local = (d: Date) => {
  const x = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return x.toISOString().slice(0, 16);
};
const show = (d: Date) =>
  d.toLocaleString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

function TermRow({
  term,
  saved,
}: {
  term: number;
  saved?: { opensAt: Date; closesAt: Date };
}) {
  const utils = api.useUtils();
  const [opens, setOpens] = useState(saved ? local(saved.opensAt) : "");
  const [closes, setCloses] = useState(saved ? local(saved.closesAt) : "");
  const [msg, setMsg] = useState<string | null>(null);
  const done = async () => {
    await utils.admin.encodingWindows.invalidate();
  };
  const set = api.admin.setEncodingWindow.useMutation({
    onSuccess: async () => {
      setMsg("✓ Saved");
      await done();
    },
    onError: (e) => setMsg(e.message),
  });
  const clear = api.admin.clearEncodingWindow.useMutation({
    onSuccess: async () => {
      setOpens("");
      setCloses("");
      setMsg("Schedule removed");
      await done();
    },
    onError: (e) => setMsg(e.message),
  });
  const now = Date.now();
  const status = !saved
    ? { text: "Not set", cls: "bg-slate-100 text-slate-700" }
    : now < saved.opensAt.getTime()
      ? { text: "Not open yet", cls: "bg-amber-100 text-amber-800" }
      : now > saved.closesAt.getTime()
        ? { text: "Closed", cls: "bg-slate-200 text-slate-700" }
        : { text: "Open", cls: "bg-emerald-100 text-emerald-800" };
  const left =
    saved && status.text === "Open" ? saved.closesAt.getTime() - now : 0;
  const days = Math.floor(left / 86400000);
  const hours = Math.floor((left % 86400000) / 3600000);

  return (
    <div className="border-line bg-surface space-y-3 rounded-2xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-ink text-lg font-extrabold">Term {term}</h2>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${status.cls}`}
        >
          {status.text}
          {status.text === "Open" && ` · closes in ${days}d ${hours}h`}
        </span>
      </div>
      {saved && (
        <p className="text-muted text-sm">
          {show(saved.opensAt)} → {show(saved.closesAt)}
        </p>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm font-semibold">
          Opens
          <input
            type="datetime-local"
            value={opens}
            onChange={(e) => setOpens(e.target.value)}
            className="border-line mt-1 block rounded-lg border px-2 py-1.5"
          />
        </label>
        <label className="text-sm font-semibold">
          Closes (deadline)
          <input
            type="datetime-local"
            value={closes}
            onChange={(e) => setCloses(e.target.value)}
            className="border-line mt-1 block rounded-lg border px-2 py-1.5"
          />
        </label>
        <button
          type="button"
          disabled={!opens || !closes || set.isPending}
          onClick={() => {
            setMsg(null);
            set.mutate({
              term,
              opensAt: new Date(opens),
              closesAt: new Date(closes),
            });
          }}
          className="bg-navy rounded-lg px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => {
            const d = new Date();
            setOpens(local(d));
            setCloses(local(new Date(d.getTime() + 7 * 86400000)));
          }}
          className="border-line rounded-lg border px-3 py-2 text-sm font-semibold"
        >
          Open now for 7 days
        </button>
        {saved && (
          <button
            type="button"
            disabled={clear.isPending}
            onClick={() => {
              if (confirm(`Remove the Term ${term} schedule?`))
                clear.mutate({ term });
            }}
            className="rounded-lg px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
          >
            Remove
          </button>
        )}
      </div>
      {msg && <p className="text-sm font-semibold text-slate-700">{msg}</p>}
    </div>
  );
}

export function EncodingSchedule() {
  const q = api.admin.encodingWindows.useQuery();
  if (q.isPending) return <p className="text-muted text-sm">Loading…</p>;
  if (q.error)
    return <p className="text-sm text-rose-700">{q.error.message}</p>;
  const rows = q.data;
  const any = rows.length > 0;
  return (
    <div className="space-y-3">
      <p
        className={`rounded-xl px-4 py-3 text-sm font-semibold ${any ? "bg-sky-50 text-sky-900" : "bg-amber-50 text-amber-900"}`}
      >
        {any
          ? "A schedule is set: outside the open window, teachers can view grades but not type them. TLE (one-term) can be typed while any term is open."
          : "No schedule yet: teachers can type grades anytime. Set a window below to control it."}
      </p>
      {[1, 2, 3].map((t) => {
        const w = rows.find((r) => r.term === t);
        return (
          <TermRow
            key={`${t}-${w?.opensAt.toString()}-${w?.closesAt.toString()}`}
            term={t}
            saved={w}
          />
        );
      })}
    </div>
  );
}
