"use client";

import jsQR from "jsqr";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { api } from "~/trpc/react";

type Status = "PRESENT" | "ABSENT" | "TARDY" | "EXCUSED";
const LABEL: Record<Status, string> = {
  PRESENT: "Present",
  ABSENT: "Absent",
  TARDY: "Late",
  EXCUSED: "Excused",
};
const CHIP: Record<Status, string> = {
  PRESENT: "bg-emerald-100 text-emerald-800",
  ABSENT: "bg-rose-100 text-rose-800",
  TARDY: "bg-amber-100 text-amber-800",
  EXCUSED: "bg-sky-100 text-sky-800",
};

/** First visit: the teacher picks the section they advise. */
export function ClaimSection({
  rooms,
}: {
  rooms: {
    id: string;
    label: string;
    adviser: string | null;
    mine: boolean;
    learners: number;
  }[];
}) {
  const router = useRouter();
  const claim = api.advisory.claim.useMutation({
    onSuccess: () => {
      router.push("/teacher/advisory");
      router.refresh();
    },
  });
  if (rooms.length === 0) {
    return (
      <p className="border-line bg-surface text-muted rounded-2xl border p-6 text-sm">
        Your school has no sections yet. Ask the school admin to add the
        sections (Admin → People) and put the learners in them.
      </p>
    );
  }
  return (
    <section className="border-line bg-surface rounded-2xl border p-6">
      <h2 className="text-ink text-lg font-extrabold">
        Which section do you advise?
      </h2>
      <p className="text-muted mt-1 text-sm">
        Tap your advisory class. Sections with another adviser can&apos;t be
        chosen; ask the school admin if that&apos;s wrong. Your attendance
        records stay with each section if you switch.
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {rooms.map((r) => (
          <button
            key={r.id}
            type="button"
            disabled={claim.isPending || !!r.adviser}
            onClick={() => claim.mutate({ homeroomId: r.id })}
            className={`hover:border-brand hover:bg-brand-soft rounded-xl border px-4 py-3 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${r.mine ? "border-brand bg-brand-soft" : "border-line"}`}
          >
            <span className="text-ink block font-bold">
              {r.label}
              {r.mine ? " · your section now" : ""}
            </span>
            <span className="text-muted block text-xs">
              {r.learners} learners{r.adviser ? ` · adviser: ${r.adviser}` : ""}
            </span>
          </button>
        ))}
      </div>
      {claim.error && (
        <p className="mt-3 text-sm text-rose-600">{claim.error.message}</p>
      )}
    </section>
  );
}

/** A short beep after each scan (a tone, not a voice). */
function beep(ok: boolean) {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = ok ? 880 : 220;
    gain.gain.value = 0.08;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (ok ? 0.12 : 0.3));
    osc.onended = () => void ctx.close();
  } catch {
    // no sound on this device
  }
}

export function AdvisoryDay({ today }: { today: string }) {
  const [date, setDate] = useState(today);
  const [late, setLate] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [showParents, setShowParents] = useState(false);
  const utils = api.useUtils();
  const day = api.advisory.day.useQuery({ date });
  const refresh = () => void utils.advisory.day.invalidate({ date });

  const scan = api.advisory.scan.useMutation({
    onSuccess: (r) => {
      beep(r.ok);
      setFlash(
        r.ok
          ? {
              ok: true,
              text: `${r.again ? "Already in: " : ""}${r.name} · ${LABEL[r.status as Status]}`,
            }
          : { ok: false, text: r.message },
      );
      if (r.ok) refresh();
    },
    onError: (e) => {
      beep(false);
      setFlash({ ok: false, text: e.message });
    },
  });
  const mark = api.advisory.mark.useMutation({ onSuccess: refresh });
  const setSex = api.advisory.setSex.useMutation({ onSuccess: refresh });
  const finish = api.advisory.finishDay.useMutation({ onSuccess: refresh });

  const lateRef = useRef(late);
  lateRef.current = late;
  const dateRef = useRef(date);
  dateRef.current = date;
  const onCode = useCallback(
    (text: string) =>
      scan.mutate({ code: text, date: dateRef.current, late: lateRef.current }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const learners = day.data?.learners ?? [];
  const count = (s: Status) => learners.filter((l) => l.status === s).length;
  const notYet = learners.filter((l) => !l.status).length;
  const missingSex = learners.filter((l) => !l.sex).length;
  const month = date.slice(0, 7);

  return (
    <div className="grid gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
      <div className="space-y-4">
        <section className="border-line bg-surface rounded-2xl border p-5">
          <div className="flex items-center justify-between gap-3">
            <label
              className="text-muted text-sm font-semibold"
              htmlFor="adv-date"
            >
              Date
            </label>
            <input
              id="adv-date"
              type="date"
              value={date}
              max={today}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className="border-line bg-canvas text-ink rounded-lg border px-3 py-1.5 text-sm font-semibold"
            />
          </div>

          {scanning ? (
            <Scanner onCode={onCode} onStop={() => setScanning(false)} />
          ) : (
            <button
              type="button"
              onClick={() => {
                setFlash(null);
                setScanning(true);
              }}
              className="bg-navy hover:bg-navy-deep mt-4 w-full rounded-xl px-4 py-3.5 text-[15px] font-bold text-white transition"
            >
              📷 Start scanning QR codes
            </button>
          )}

          <label className="text-ink mt-3 flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={late}
              onChange={(e) => setLate(e.target.checked)}
              className="size-4"
            />
            Mark scans as <b>late</b> (after class starts)
          </label>

          {flash && (
            <p
              role="status"
              className={`mt-3 rounded-xl px-4 py-3 text-sm font-bold ${flash.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"}`}
            >
              {flash.ok ? "✓ " : "✕ "}
              {flash.text}
            </p>
          )}
        </section>

        <section className="border-line bg-surface rounded-2xl border p-5">
          <div className="grid grid-cols-4 gap-2 text-center">
            {(["PRESENT", "TARDY", "ABSENT", "EXCUSED"] as const).map((s) => (
              <div key={s} className={`rounded-xl px-2 py-2 ${CHIP[s]}`}>
                <p className="text-xl font-black">{count(s)}</p>
                <p className="text-[11px] font-bold">{LABEL[s]}</p>
              </div>
            ))}
          </div>
          <p className="text-muted mt-3 text-sm">
            {notYet > 0
              ? `${notYet} not scanned yet.`
              : learners.length
                ? "Everyone is marked for this day."
                : ""}
          </p>
          <button
            type="button"
            disabled={finish.isPending || notYet === 0}
            onClick={() => {
              if (
                confirm(
                  `Mark the ${notYet} learner(s) not scanned as ABSENT for ${date}?`,
                )
              )
                finish.mutate({ date });
            }}
            className="mt-3 w-full rounded-xl border border-rose-300 px-4 py-2.5 text-sm font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-40"
          >
            Finish today: mark the rest absent
          </button>
          <Link
            href={`/teacher/advisory/sf2?month=${month}`}
            className="bg-brand mt-3 block rounded-xl px-4 py-2.5 text-center text-sm font-bold text-white transition hover:opacity-90"
          >
            📄 Open School Form 2 for {month}
          </Link>
          <Link
            href="/teacher/advisory/qr"
            className="border-line text-ink hover:bg-canvas mt-2 block rounded-xl border px-4 py-2.5 text-center text-sm font-bold transition"
          >
            🖨️ Print learners&apos; QR codes
          </Link>
        </section>

        <section className="border-line bg-surface rounded-2xl border p-5">
          <h2 className="text-ink font-extrabold">📑 School Forms</h2>
          <p className="text-muted mt-0.5 text-xs">
            Made from Momo&apos;s attendance and grades. Open, then Print.
          </p>
          <div className="mt-3 grid gap-2">
            {[
              {
                href: "/teacher/advisory/sf1",
                label: "SF1 · School register",
                hint: "learner list",
              },
              {
                href: `/teacher/advisory/sf2?month=${month}`,
                label: "SF2 · Daily attendance",
                hint: "monthly",
              },
              {
                href: "/teacher/advisory/summary",
                label: "📊 Summary sheet · all subjects",
                hint: "per term + final",
              },
              {
                href: "/teacher/advisory/quarterly",
                label: "📋 Summary of Quarterly Grades",
                hint: "each subject",
              },
              {
                href: "/teacher/advisory/sf5",
                label: "SF5 · Promotion report",
                hint: "end of year",
              },
              {
                href: "/teacher/advisory/report-cards",
                label: "SF9 · Report cards / SF10",
                hint: "each learner",
              },
              {
                href: "/teacher/advisory/honors",
                label: "🏅 Honors · List of awardees",
                hint: "Academic Excellence",
              },
              {
                href: "/teacher/advisory/anecdotal",
                label: "📝 Anecdotal records",
                hint: "each learner",
              },
            ].map((r) => (
              <Link
                key={r.href}
                href={r.href}
                className="border-line hover:border-brand hover:bg-brand-soft flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition"
              >
                <span className="text-ink text-sm font-bold">{r.label}</span>
                <span className="text-muted text-xs">{r.hint} ›</span>
              </Link>
            ))}
          </div>
        </section>

        <TextingCard />
      </div>

      <section className="sheet-navy border-line bg-surface overflow-hidden rounded-2xl border">
        <div className="border-line flex items-center justify-between border-b px-5 py-3">
          <div className="flex items-center gap-3">
            <h2 className="text-ink font-extrabold">
              Learners ({learners.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowParents((v) => !v)}
              className="text-brand text-xs font-bold hover:underline"
            >
              {showParents ? "Hide parents' numbers" : "📱 Parents' numbers"}
            </button>
          </div>
          {missingSex > 0 && (
            <p className="text-xs font-semibold text-amber-700">
              Set M/F for {missingSex} learner(s): SF2 lists males and females
              separately.
            </p>
          )}
        </div>
        {day.isLoading ? (
          <p className="text-muted p-5 text-sm">Loading…</p>
        ) : learners.length === 0 ? (
          <p className="text-muted p-5 text-sm">
            No learners in this section yet. Ask the school admin to put them in
            the section.
          </p>
        ) : (
          <ul className="divide-line divide-y">
            {learners.map((l) => (
              <li key={l.id} className="px-5 py-2.5">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/teacher/advisory/learner/${l.id}`}
                      className="text-ink hover:text-brand block truncate text-sm font-bold hover:underline"
                    >
                      {l.name}
                    </Link>
                    <p className="text-muted text-xs">
                      <Link
                        href={`/teacher/advisory/learner/${l.id}`}
                        className="text-brand mr-1 font-bold hover:underline"
                      >
                        📚 Subjects
                      </Link>
                      LRN {l.lrn}
                      {l.scannedAt
                        ? ` · scanned ${new Date(l.scannedAt).toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" })}`
                        : ""}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    {(["M", "F"] as const).map((sx) => (
                      <button
                        key={sx}
                        type="button"
                        onClick={() =>
                          l.sex !== sx &&
                          setSex.mutate({ studentId: l.id, sex: sx })
                        }
                        className={`size-7 rounded-md text-xs font-black ${l.sex === sx ? "bg-navy text-white" : "bg-canvas text-muted hover:text-ink"}`}
                        title={sx === "M" ? "Male" : "Female"}
                      >
                        {sx}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1">
                    {(["PRESENT", "TARDY", "ABSENT", "EXCUSED"] as const).map(
                      (s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() =>
                            mark.mutate({
                              studentId: l.id,
                              date,
                              status: l.status === s ? null : s,
                            })
                          }
                          className={`rounded-md px-2 py-1 text-[11px] font-bold transition ${l.status === s ? CHIP[s] : "bg-canvas text-muted hover:text-ink"}`}
                        >
                          {LABEL[s]}
                        </button>
                      ),
                    )}
                  </div>
                </div>
                {showParents && (
                  <ParentRow
                    studentId={l.id}
                    phone={l.parentPhone}
                    consent={l.parentConsent}
                    onSaved={refresh}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/** The phone or laptop camera, reading QR codes with jsQR. */
function Scanner({
  onCode,
  onStop,
}: {
  onCode: (text: string) => void;
  onStop: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let raf = 0;
    let last = { text: "", at: 0 };
    let stopped = false;

    const tick = () => {
      if (stopped) return;
      const v = video.current;
      const c = canvas.current;
      if (v && c && v.readyState === v.HAVE_ENOUGH_DATA) {
        const w = 480;
        const h = Math.round((v.videoHeight / v.videoWidth) * w) || 360;
        c.width = w;
        c.height = h;
        const g = c.getContext("2d", { willReadFrequently: true });
        if (g) {
          g.drawImage(v, 0, 0, w, h);
          const found = jsQR(g.getImageData(0, 0, w, h).data, w, h, {
            inversionAttempts: "dontInvert",
          });
          const now = Date.now();
          // The same QR is read again only after 4 seconds.
          if (
            found?.data &&
            (found.data !== last.text || now - last.at > 4000)
          ) {
            last = { text: found.data, at: now };
            onCode(found.data);
          }
        }
      }
      raf = requestAnimationFrame(tick);
    };

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((s) => {
        stream = s;
        if (video.current) {
          video.current.srcObject = s;
          void video.current.play();
        }
        raf = requestAnimationFrame(tick);
      })
      .catch(() =>
        setError(
          "Momo can't use the camera. Allow camera access for this site, or open Momo in its own browser tab (not inside the School Hub).",
        ),
      );
    if (!navigator.mediaDevices)
      setError(
        "This browser has no camera access. Open Momo in Chrome or Safari.",
      );

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onCode]);

  return (
    <div className="mt-4">
      {error ? (
        <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {error}
        </p>
      ) : (
        <div className="relative overflow-hidden rounded-xl bg-black">
          <video
            ref={video}
            playsInline
            muted
            className="aspect-[4/3] w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-[18%] rounded-2xl border-4 border-white/80" />
        </div>
      )}
      <canvas ref={canvas} className="hidden" />
      <button
        type="button"
        onClick={onStop}
        className="border-line text-ink hover:bg-canvas mt-2 w-full rounded-xl border px-4 py-2 text-sm font-bold"
      >
        Stop camera
      </button>
    </div>
  );
}

/** A learner's parent mobile number and consent to attendance texts. */
function ParentRow({
  studentId,
  phone,
  consent,
  onSaved,
}: {
  studentId: string;
  phone: string | null;
  consent: boolean;
  onSaved: () => void;
}) {
  const [value, setValue] = useState(phone ? `0${phone.slice(3)}` : "");
  const [agreed, setAgreed] = useState(consent);
  const save = api.advisory.setParent.useMutation({ onSuccess: onSaved });
  const changed =
    value !== (phone ? `0${phone.slice(3)}` : "") || agreed !== consent;
  return (
    <div className="bg-canvas mt-2 flex flex-wrap items-center gap-2 rounded-lg px-3 py-2">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        inputMode="tel"
        placeholder="Parent's mobile, e.g. 0917 123 4567"
        className="border-line bg-surface text-ink w-56 rounded-md border px-2 py-1 text-sm"
      />
      <label className="text-ink flex items-center gap-1.5 text-xs font-semibold">
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className="size-4"
        />
        Parent agreed to receive texts
      </label>
      <button
        type="button"
        disabled={!changed || save.isPending}
        onClick={() =>
          save.mutate({ studentId, phone: value, consent: agreed })
        }
        className="bg-navy rounded-md px-3 py-1 text-xs font-bold text-white disabled:opacity-40"
      >
        {save.isPending ? "Saving…" : "Save"}
      </button>
      {save.error && (
        <span className="text-xs text-rose-600">{save.error.message}</span>
      )}
      <ParentCode studentId={studentId} />
    </div>
  );
}

/** The learner's parent-portal code, to give the parent (made on first tap). */
function ParentCode({ studentId }: { studentId: string }) {
  const code = api.advisory.parentCode.useMutation();
  return (
    <span className="flex items-center gap-2 text-xs">
      {code.data ? (
        <>
          <span className="text-muted font-semibold">Parent portal code:</span>
          <b className="bg-surface border-line rounded-md border px-2 py-0.5 font-mono text-sm tracking-widest">
            {code.data.code}
          </b>
          <button
            type="button"
            onClick={() =>
              confirm(
                "Make a new code? The old one will stop working for parents who haven't joined yet.",
              ) && code.mutate({ studentId, renew: true })
            }
            className="text-muted hover:text-ink font-semibold underline"
          >
            new code
          </button>
        </>
      ) : (
        <button
          type="button"
          disabled={code.isPending}
          onClick={() => code.mutate({ studentId })}
          className="border-brand text-brand hover:bg-brand-soft rounded-md border px-2.5 py-1 font-bold"
        >
          {code.isPending ? "…" : "👪 Show parent portal code"}
        </button>
      )}
      {code.error && (
        <span className="text-rose-600">{code.error.message}</span>
      )}
    </span>
  );
}

/** The adviser's Android phone that texts parents (SMS Gateway for Android). */
function TextingCard() {
  const gw = api.advisory.gateway.useQuery();
  const utils = api.useUtils();
  const [open, setOpen] = useState(false);
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [arrival, setArrival] = useState(true);
  const [absent, setAbsent] = useState(true);
  const [testTo, setTestTo] = useState("");
  useEffect(() => {
    if (gw.data) {
      setLogin(gw.data.login);
      setArrival(gw.data.sendArrival);
      setAbsent(gw.data.sendAbsent);
    }
  }, [gw.data]);
  const save = api.advisory.saveGateway.useMutation({
    onSuccess: () => {
      setPassword("");
      void utils.advisory.gateway.invalidate();
    },
  });
  const remove = api.advisory.removeGateway.useMutation({
    onSuccess: () => void utils.advisory.gateway.invalidate(),
  });
  const test = api.advisory.testGateway.useMutation();
  const on = !!gw.data;

  return (
    <section className="border-line bg-surface rounded-2xl border p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-ink font-extrabold">📱 Text parents</h2>
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${on ? "bg-emerald-100 text-emerald-800" : "bg-canvas text-muted"}`}
        >
          {on ? "On" : "Off"}
        </span>
      </div>
      <p className="text-muted mt-1 text-sm">
        Your Android phone texts parents from your own number when a learner is
        scanned, and when you finish the day for those absent. Only parents who
        agreed get texts.
      </p>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-brand mt-2 text-sm font-bold hover:underline"
      >
        {open ? "Close setup" : on ? "Settings" : "Set up my phone"}
      </button>
      {open && (
        <div className="mt-3 space-y-3 text-sm">
          {!on && (
            <ol className="text-muted list-decimal space-y-1 pl-5 text-xs leading-relaxed">
              <li>
                On your Android phone, install <b>SMS Gateway for Android</b>{" "}
                from github.com/capcom6/android-sms-gateway/releases (allow
                &ldquo;install unknown apps&rdquo;).
              </li>
              <li>
                Open it, turn on <b>Cloud Server</b>, tap <b>Start Service</b>,
                keep <b>Sign Up</b> and confirm. Allow SMS permission.
              </li>
              <li>
                In the app&apos;s <b>Cloud Server</b> section, copy the{" "}
                <b>username</b> and <b>password</b> into the boxes below.
              </li>
            </ol>
          )}
          <input
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            placeholder="Username from the app"
            className="border-line bg-canvas text-ink w-full rounded-lg border px-3 py-2"
          />
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            placeholder={
              on ? "Password (leave blank to keep)" : "Password from the app"
            }
            className="border-line bg-canvas text-ink w-full rounded-lg border px-3 py-2"
          />
          <label className="text-ink flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={arrival}
              onChange={(e) => setArrival(e.target.checked)}
              className="size-4"
            />
            Text when a learner arrives (or is late)
          </label>
          <label className="text-ink flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={absent}
              onChange={(e) => setAbsent(e.target.checked)}
              className="size-4"
            />
            Text when a learner is absent (Finish today)
          </label>
          <button
            type="button"
            disabled={save.isPending || !login.trim()}
            onClick={() =>
              save.mutate({
                login,
                password: password || undefined,
                sendArrival: arrival,
                sendAbsent: absent,
              })
            }
            className="bg-navy w-full rounded-lg px-3 py-2 font-bold text-white disabled:opacity-40"
          >
            {save.isPending ? "Saving…" : "Save"}
          </button>
          {save.error && (
            <p className="text-xs text-rose-600">{save.error.message}</p>
          )}
          {save.isSuccess && (
            <p className="text-xs font-semibold text-emerald-700">Saved.</p>
          )}
          {on && (
            <>
              <div className="flex gap-2">
                <input
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                  inputMode="tel"
                  placeholder="Your other number, for a test"
                  className="border-line bg-canvas text-ink min-w-0 flex-1 rounded-lg border px-3 py-2"
                />
                <button
                  type="button"
                  disabled={test.isPending || !testTo.trim()}
                  onClick={() => test.mutate({ phone: testTo })}
                  className="border-line text-ink rounded-lg border px-3 py-2 font-bold disabled:opacity-40"
                >
                  {test.isPending ? "Sending…" : "Send test"}
                </button>
              </div>
              {test.error && (
                <p className="text-xs text-rose-600">{test.error.message}</p>
              )}
              {test.isSuccess && (
                <p className="text-xs font-semibold text-emerald-700">
                  Sent to your phone to text out. Check that it arrives.
                </p>
              )}
              <button
                type="button"
                onClick={() =>
                  confirm("Stop texting parents and remove this phone?") &&
                  remove.mutate()
                }
                className="text-xs font-bold text-rose-600 hover:underline"
              >
                Stop texting and remove this phone
              </button>
            </>
          )}
        </div>
      )}
    </section>
  );
}
