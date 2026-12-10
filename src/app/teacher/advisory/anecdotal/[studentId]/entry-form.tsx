"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "~/trpc/react";

/** "YYYY-MM-DDTHH:mm" now, in the browser's time. */
const nowLocal = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};

export function AddAnecdote({ studentId }: { studentId: string }) {
  const router = useRouter();
  const [date, setDate] = useState(nowLocal);
  const [place, setPlace] = useState("");
  const [incident, setIncident] = useState("");
  const [interpretation, setInterpretation] = useState("");
  const [actionTaken, setActionTaken] = useState("");
  const add = api.advisory.addAnecdote.useMutation({
    onSuccess: () => {
      setPlace("");
      setIncident("");
      setInterpretation("");
      setActionTaken("");
      setDate(nowLocal());
      router.refresh();
    },
  });
  const box =
    "border-line mt-1 block w-full rounded-lg border px-3 py-2 text-sm";
  return (
    <form
      className="border-line bg-surface space-y-3 rounded-2xl border p-5"
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate({
          studentId,
          date: new Date(date),
          place,
          incident,
          interpretation,
          actionTaken,
        });
      }}
    >
      <h2 className="text-ink font-extrabold">✍️ Add an entry</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">
          Date and time
          <input
            type="datetime-local"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className={box}
            required
          />
        </label>
        <label className="text-sm font-semibold">
          Place
          <input
            value={place}
            onChange={(e) => setPlace(e.target.value)}
            placeholder="e.g. Classroom"
            className={box}
          />
        </label>
      </div>
      <label className="block text-sm font-semibold">
        What happened (facts only)
        <textarea
          value={incident}
          onChange={(e) => setIncident(e.target.value)}
          rows={3}
          className={box}
          required
        />
      </label>
      <label className="block text-sm font-semibold">
        Comment / interpretation
        <textarea
          value={interpretation}
          onChange={(e) => setInterpretation(e.target.value)}
          rows={2}
          className={box}
        />
      </label>
      <label className="block text-sm font-semibold">
        Action taken
        <textarea
          value={actionTaken}
          onChange={(e) => setActionTaken(e.target.value)}
          rows={2}
          className={box}
        />
      </label>
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={add.isPending}
          className="bg-navy rounded-lg px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
        >
          {add.isPending ? "Saving…" : "Save entry"}
        </button>
        {add.error && (
          <p className="text-sm font-semibold text-rose-700">
            {add.error.message}
          </p>
        )}
      </div>
    </form>
  );
}

export function DeleteAnecdote({ id }: { id: string }) {
  const router = useRouter();
  const del = api.advisory.deleteAnecdote.useMutation({
    onSuccess: () => router.refresh(),
  });
  return (
    <button
      type="button"
      disabled={del.isPending}
      onClick={() => {
        if (confirm("Delete this entry?")) del.mutate({ id });
      }}
      className="mt-1 block text-[10px] font-semibold text-rose-700 hover:underline print:hidden"
    >
      Delete
    </button>
  );
}
