"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { PLAN_LABEL, PLANS, type PlanId } from "~/server/lib/plan";
import { api, type RouterOutputs } from "~/trpc/react";

type Row = RouterOutputs["plan"]["list"][number];

const ymd = (d: Date | null) =>
  d ? new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Manila" }) : "";

/** End of the school year: May 31 of the coming year. */
const schoolYearEnd = () => {
  const now = new Date();
  const y = now.getMonth() >= 5 ? now.getFullYear() + 1 : now.getFullYear();
  return `${y}-05-31`;
};

export function PlansManager({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const list = rows.filter((r) =>
    `${r.name} ${r.email ?? ""} ${r.school}`
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  const paid = rows.filter((r) => !["FREE", "LEGACY"].includes(r.plan)).length;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, email or school"
          className="border-line w-72 rounded-xl border px-3 py-2 text-sm"
        />
        <span className="text-muted text-sm">
          {rows.length} teachers · {paid} paid
        </span>
      </div>
      <div className="border-line bg-surface overflow-x-auto rounded-2xl border">
        <table className="w-full text-left text-sm">
          <thead className="bg-canvas text-muted text-[11px] font-bold uppercase">
            <tr>
              <th className="px-4 py-3">Teacher</th>
              <th className="px-4 py-3">School</th>
              <th className="px-4 py-3">Classes</th>
              <th className="px-4 py-3">Plan</th>
              <th className="px-4 py-3">Until</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {list.map((r) => (
              <PlanRow key={r.id} r={r} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PlanRow({ r }: { r: Row }) {
  const router = useRouter();
  const [plan, setPlan] = useState<PlanId>(r.plan as PlanId);
  const [until, setUntil] = useState(ymd(r.planUntil));
  const set = api.plan.set.useMutation({ onSuccess: () => router.refresh() });
  const paid = plan !== "FREE" && plan !== "LEGACY";
  const changed = plan !== r.plan || until !== ymd(r.planUntil);
  const expired = paid && r.planUntil && new Date(r.planUntil) < new Date();
  return (
    <tr>
      <td className="px-4 py-3">
        <p className="text-ink font-bold">{r.name}</p>
        <p className="text-muted text-xs">{r.email}</p>
      </td>
      <td className="text-muted px-4 py-3 text-xs">{r.school}</td>
      <td className="px-4 py-3">{r.classes}</td>
      <td className="px-4 py-3">
        <select
          value={plan}
          onChange={(e) => {
            const p = e.target.value as PlanId;
            setPlan(p);
            if (p !== "FREE" && p !== "LEGACY" && !until)
              setUntil(schoolYearEnd());
          }}
          className="border-line rounded-lg border px-2 py-1.5 text-sm"
        >
          {PLANS.map((p) => (
            <option key={p} value={p}>
              {PLAN_LABEL[p]}
            </option>
          ))}
        </select>
      </td>
      <td className="px-4 py-3">
        {paid ? (
          <input
            type="date"
            value={until}
            onChange={(e) => setUntil(e.target.value)}
            className="border-line rounded-lg border px-2 py-1 text-sm"
          />
        ) : (
          <span className="text-muted">—</span>
        )}
        {expired && (
          <span className="ml-2 text-xs font-bold text-rose-600">ended</span>
        )}
      </td>
      <td className="px-4 py-3">
        {changed && (
          <button
            type="button"
            disabled={set.isPending}
            onClick={() =>
              set.mutate({ teacherId: r.id, plan, until: paid ? until : "" })
            }
            className="bg-navy rounded-lg px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
          >
            {set.isPending ? "Saving…" : "Save"}
          </button>
        )}
      </td>
    </tr>
  );
}
