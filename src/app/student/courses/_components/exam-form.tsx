"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NETWORK_MESSAGE, retryDelay, retryNetwork } from "~/lib/retry";

import { Card } from "~/app/_components/ui";
import { api } from "~/trpc/react";

type ExamQuestion = {
  id: string;
  prompt: string;
  options: { id: string; label: string; text: string }[];
};

export type ExamRun = {
  attemptId: string;
  questions: ExamQuestion[];
  answers: Record<string, string>;
  secondsLeft: number;
  minutes: number;
  focusLosses: number;
  /** Leaving the screen this many times submits the Exam. */
  maxLeaves: number;
};

/** Full screen where the device allows it (not on iPhone). */
function enterFullscreen() {
  const el = document.documentElement;
  if (!document.fullscreenElement && el.requestFullscreen) {
    el.requestFullscreen().catch(() => undefined);
  }
}
function exitFullscreen() {
  if (document.fullscreenElement && document.exitFullscreen) {
    document.exitFullscreen().catch(() => undefined);
  }
}

const mmss = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/**
 * The course Exam: the whole test on one clock. Students move freely
 * between the questions (skip, go back, change an answer), every choice is
 * saved at once, and they submit all their answers together. When the time
 * is up the saved answers are submitted for them.
 */
export function ExamForm({
  assessmentId,
  questionCount,
  minutes,
  sample,
  run,
}: {
  assessmentId: string;
  questionCount: number;
  minutes: number;
  sample: boolean;
  run: ExamRun | null;
}) {
  if (run) return <RunningExam key={run.attemptId} run={run} />;
  return (
    <StartExam
      assessmentId={assessmentId}
      questionCount={questionCount}
      minutes={minutes}
      sample={sample}
    />
  );
}

function StartExam({
  assessmentId,
  questionCount,
  minutes,
  sample,
}: {
  assessmentId: string;
  questionCount: number;
  minutes: number;
  sample: boolean;
}) {
  const router = useRouter();
  const start = api.assessment.startUnitQuiz.useMutation({
    onSuccess: () => router.refresh(),
  });
  return (
    <Card className="p-6">
      <h2 className="text-ink text-lg font-extrabold">Before you start</h2>
      <ul className="text-muted mt-3 list-disc space-y-1.5 pl-5 text-sm">
        <li>
          <b>{questionCount} questions</b> in <b>{minutes} minutes</b>. The
          clock starts when you press Start and keeps running even if you close
          the page.
        </li>
        <li>
          Don&apos;t know an answer? <b>Skip</b> it and come back later. You can
          go back to any question and change your answer while you still have
          time.
        </li>
        <li>
          Your answers are saved as you pick them. When you are sure, press{" "}
          <b>Submit Exam</b> to hand in all your answers at once.
        </li>
        <li>
          When the time is up, your saved answers are submitted for you.
          Questions with no answer count as wrong. After you submit, you see
          your score.
        </li>
        <li>
          <b>Don&apos;t leave Momo</b> while taking the Exam: no switching apps
          or tabs, no minimizing, no turning off the screen. Each time you
          leave, you get a warning and your teacher sees it. The 3rd time, your
          Exam is submitted right away.
        </li>
        <li>
          {sample
            ? "Sample student: you can take it again as many times as you like."
            : "You have one try, so be ready before you start."}
        </li>
      </ul>
      {start.error && (
        <p className="mt-3 text-sm text-rose-600">{start.error.message}</p>
      )}
      <button
        type="button"
        onClick={() => {
          enterFullscreen();
          start.mutate({ assessmentId });
        }}
        disabled={start.isPending}
        className="bg-brand mt-5 rounded-xl px-5 py-3 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-50"
      >
        {start.isPending ? "Starting…" : `Start the Exam (${minutes} minutes)`}
      </button>
    </Card>
  );
}

function RunningExam({ run }: { run: ExamRun }) {
  const router = useRouter();
  const total = run.questions.length;
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>(run.answers);
  const [saving, setSaving] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [focusLosses, setFocusLosses] = useState(run.focusLosses);
  const deadline = useRef(Date.now() + run.secondsLeft * 1000);
  const [left, setLeft] = useState(run.secondsLeft);

  const save = api.assessment.saveExamAnswer.useMutation();
  // The newest pick per question: a retry of an older pick is dropped.
  const latest = useRef<Record<string, string | null>>({});
  const submit = api.assessment.submitExam.useMutation({
    retry: retryNetwork,
    retryDelay,
    onSuccess: () => router.refresh(),
    onError: (e) => {
      setError(e.data ? e.message : NETWORK_MESSAGE);
      router.refresh();
    },
  });
  // Leaving the screen: a warning that blocks the Exam until the student
  // comes back; on the last allowed time the Exam is submitted.
  const [warning, setWarning] = useState<number | null>(null);
  const leave = api.assessment.reportExamLeave.useMutation({
    onSuccess: (result) => {
      setFocusLosses(result.leaves);
      if (result.submitted) router.refresh();
      else setWarning(result.leaves);
    },
    onError: () => router.refresh(),
  });

  useEffect(() => () => exitFullscreen(), []);

  // No "Momo was updated — tap to refresh" during the Exam: that reload
  // would count as leaving Momo (see globals.css).
  useEffect(() => {
    document.documentElement.dataset.exam = "running";
    return () => {
      delete document.documentElement.dataset.exam;
    };
  }, []);

  // The whole-test clock; at zero the saved answers are submitted.
  const submitRef = useRef(() => submit.mutate({ attemptId: run.attemptId }));
  submitRef.current = () => {
    if (!submit.isPending && !submit.isSuccess) {
      submit.mutate({ attemptId: run.attemptId });
    }
  };
  useEffect(() => {
    const tick = () => {
      const remaining = Math.max(
        0,
        Math.ceil((deadline.current - Date.now()) / 1000),
      );
      setLeft(remaining);
      if (remaining === 0) submitRef.current();
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, []);

  // Leaving the screen is reported to the teacher.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState !== "hidden") return;
      setWarning((n) => n ?? focusLosses + 1);
      leave.mutate({ attemptId: run.attemptId });
    };
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onUnload);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.attemptId]);

  const choose = (questionId: string, optionId: string | null) => {
    if (left === 0 || submit.isPending) return;
    const before = answers[questionId];
    setAnswers((all) => {
      const next = { ...all };
      if (optionId) next[questionId] = optionId;
      else delete next[questionId];
      return next;
    });
    setError(null);
    setSaving((n) => n + 1);
    latest.current[questionId] = optionId;
    void (async () => {
      for (let tries = 0; ; tries++) {
        try {
          await save.mutateAsync({ attemptId: run.attemptId, questionId, optionId });
          break;
        } catch (err) {
          const e = err as { message: string; data?: { code?: string } | null };
          const stale = latest.current[questionId] !== optionId;
          // No answer from the server (weak Wi-Fi): wait, then send again.
          if (!e.data && !stale && tries < 4) {
            await new Promise((r) => setTimeout(r, retryDelay(tries)));
            if (latest.current[questionId] === optionId) continue;
            break;
          }
          if (stale) break; // a newer pick for this question is on its way
          // Put the old answer back so the screen shows what is saved.
          setAnswers((all) => {
            const next = { ...all };
            if (before) next[questionId] = before;
            else delete next[questionId];
            return next;
          });
          setError(e.data ? e.message : NETWORK_MESSAGE);
          if (e.data?.code === "FORBIDDEN" || e.data?.code === "CONFLICT") {
            router.refresh();
          }
          break;
        }
      }
      setSaving((n) => n - 1);
    })();
  };

  const question = run.questions[index]!;
  const answered = run.questions.filter((q) => answers[q.id]).length;
  const unanswered = total - answered;
  const firstUnanswered = run.questions.findIndex((q) => !answers[q.id]);
  const urgent = left <= 5 * 60;
  const goTo = (n: number) => {
    setIndex(Math.max(0, Math.min(total - 1, n)));
    setConfirming(false);
  };

  return (
    <div className="bg-canvas fixed inset-0 z-50 overflow-y-auto">
      <div className="mx-auto flex min-h-full max-w-3xl flex-col gap-4 px-4 py-6">
        {/* the clock and the count */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-muted text-xs font-bold tracking-wide uppercase">
              Exam · {total} questions
            </p>
            <p className="text-ink text-sm font-semibold">
              Answered {answered} of {total}
              {saving > 0 ? " · Saving…" : " · Saved ✓"}
            </p>
          </div>
          <p
            role="timer"
            aria-live={left <= 60 ? "assertive" : "off"}
            className={`rounded-xl px-4 py-2 font-mono text-2xl font-extrabold tabular-nums ${
              urgent ? "bg-rose-100 text-rose-700" : "bg-surface text-ink"
            }`}
          >
            ⏱ {mmss(left)}
          </p>
        </div>
        {focusLosses > 0 && (
          <p
            role="status"
            className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800"
          >
            ⚠ You left the Exam screen {focusLosses} of {run.maxLeaves} times.
            At {run.maxLeaves}, your Exam is submitted. Your teacher can see
            this.
          </p>
        )}
        {warning !== null && (
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="leave-title"
            className="fixed inset-0 z-[60] grid place-items-center bg-slate-900/80 p-4"
          >
            <Card className="max-w-md p-6 text-center">
              <p className="text-4xl" aria-hidden="true">
                🚫
              </p>
              <h2
                id="leave-title"
                className="mt-2 text-xl font-extrabold text-rose-700"
              >
                Don&apos;t leave the Exam!
              </h2>
              <p className="text-ink mt-2 text-sm">
                You left Momo during the Exam (
                <b>
                  {warning} of {run.maxLeaves}
                </b>
                ). Leaving, switching apps or minimizing is not allowed.
              </p>
              <p className="mt-2 text-sm font-bold text-rose-700">
                {run.maxLeaves - warning <= 1
                  ? "If you leave one more time, your Exam will be submitted right away."
                  : `If you leave ${run.maxLeaves - warning} more times, your Exam will be submitted.`}
              </p>
              <p className="text-muted mt-2 text-xs">
                The clock kept running while you were away.
              </p>
              <button
                type="button"
                onClick={() => {
                  enterFullscreen();
                  setWarning(null);
                }}
                className="bg-brand mt-5 w-full rounded-xl px-5 py-3 text-sm font-bold text-white hover:opacity-90"
              >
                I understand, back to the Exam
              </button>
            </Card>
          </div>
        )}

        {/* the question */}
        <Card className="p-6">
          <p className="text-muted text-xs font-bold tracking-wide uppercase">
            Question {index + 1} of {total}
            {!answers[question.id] && (
              <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-amber-800 normal-case">
                Not answered yet
              </span>
            )}
          </p>
          <p className="text-ink mt-2 text-lg font-bold whitespace-pre-line">
            {question.prompt}
          </p>
          <fieldset
            className="mt-4 grid gap-2"
            disabled={left === 0 || submit.isPending}
          >
            <legend className="sr-only">Question {index + 1}</legend>
            {question.options.map((option) => {
              const checked = answers[question.id] === option.id;
              return (
                <label
                  key={option.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                    checked
                      ? "border-brand bg-brand-soft text-ink"
                      : "border-line text-ink hover:bg-canvas"
                  }`}
                >
                  <input
                    type="radio"
                    name={`q-${question.id}`}
                    checked={checked}
                    onChange={() => choose(question.id, option.id)}
                    className="accent-brand mt-0.5"
                  />
                  <span>
                    <span className="font-bold">{option.label}.</span>{" "}
                    {option.text}
                  </span>
                </label>
              );
            })}
          </fieldset>
          {answers[question.id] && (
            <button
              type="button"
              onClick={() => choose(question.id, null)}
              className="text-muted hover:text-ink mt-2 text-xs font-semibold underline"
            >
              Clear my answer
            </button>
          )}
          {error && (
            <p role="alert" className="mt-3 text-sm text-rose-600">
              {error}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              disabled={index === 0}
              className="border-line bg-surface text-ink hover:bg-canvas rounded-xl border px-4 py-2.5 text-sm font-bold disabled:opacity-40"
            >
              ← Back
            </button>
            {index < total - 1 ? (
              <button
                type="button"
                onClick={() => goTo(index + 1)}
                className={`rounded-xl px-5 py-2.5 text-sm font-bold ${
                  answers[question.id]
                    ? "bg-brand text-white hover:opacity-90"
                    : "border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                }`}
              >
                {answers[question.id] ? "Next →" : "Skip for now →"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirming(true)}
                className="bg-navy hover:bg-navy-deep rounded-xl px-5 py-2.5 text-sm font-bold text-white"
              >
                Finish →
              </button>
            )}
          </div>
        </Card>

        {/* every question: jump to any of them */}
        <Card className="p-4">
          <p className="text-muted mb-2 text-xs font-bold tracking-wide uppercase">
            Go to a question
            <span className="ml-2 font-semibold normal-case">
              (blue = answered, white = not yet)
            </span>
          </p>
          <ol className="grid grid-cols-10 gap-1.5">
            {run.questions.map((q, n) => (
              <li key={q.id}>
                <button
                  type="button"
                  onClick={() => goTo(n)}
                  aria-label={`Question ${n + 1}${answers[q.id] ? ", answered" : ", not answered"}`}
                  aria-current={n === index ? "step" : undefined}
                  className={`h-9 w-full rounded-lg text-xs font-bold tabular-nums ${
                    answers[q.id]
                      ? "bg-brand text-white"
                      : "border-line bg-surface text-ink border"
                  } ${n === index ? "ring-navy ring-2 ring-offset-1" : ""}`}
                >
                  {n + 1}
                </button>
              </li>
            ))}
          </ol>
        </Card>

        {/* submit */}
        <Card className="p-4">
          {confirming ? (
            <div>
              <p className="text-ink text-sm font-bold">
                {unanswered > 0
                  ? `You still have ${unanswered} question${unanswered === 1 ? "" : "s"} with no answer. They will count as wrong.`
                  : "You answered every question."}{" "}
                Submit all your answers now? You can&apos;t change them after.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => submitRef.current()}
                  disabled={submit.isPending || saving > 0}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {submit.isPending
                    ? "Submitting…"
                    : saving > 0
                      ? "Saving…"
                      : "Yes, submit my answers"}
                </button>
                {unanswered > 0 && (
                  <button
                    type="button"
                    onClick={() => goTo(firstUnanswered)}
                    className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-900 hover:bg-amber-100"
                  >
                    Go to question {firstUnanswered + 1} (no answer)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="border-line bg-surface text-ink hover:bg-canvas rounded-xl border px-4 py-2.5 text-sm font-semibold"
                >
                  Keep answering
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-muted text-sm">
                Sure of your answers? Hand them all in at once.
              </p>
              <button
                type="button"
                onClick={() => setConfirming(true)}
                disabled={submit.isPending}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {submit.isPending ? "Submitting…" : "Submit Exam"}
              </button>
            </div>
          )}
          {left === 0 && (
            <p className="mt-2 text-sm font-bold text-rose-700">
              Time is up! Submitting your answers…
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}

/** After the Exam is submitted: the score only, never the answers. */
export function ExamResult({
  assessmentId,
  score,
  total,
  sample,
  courseHref,
}: {
  assessmentId: string;
  score: number;
  total: number;
  sample: boolean;
  courseHref: string;
}) {
  const router = useRouter();
  const again = api.assessment.startUnitQuiz.useMutation({
    onSuccess: () => router.refresh(),
  });
  const percent = total ? Math.round((score / total) * 100) : 0;
  const passed = percent >= 75;
  return (
    <Card
      className={`p-6 text-center ${passed ? "border-emerald-200 bg-emerald-50" : ""}`}
    >
      <p className="text-muted text-xs font-bold tracking-wide uppercase">
        Exam submitted
      </p>
      <p className="text-ink mt-2 text-5xl font-extrabold tabular-nums">
        {score}/{total}
      </p>
      <p
        className={`mt-1 text-sm font-bold ${passed ? "text-emerald-700" : "text-ink"}`}
      >
        {percent}% · {passed ? "Great job! 🎉" : "Thank you for finishing!"}
      </p>
      <p className="text-muted mx-auto mt-3 max-w-md text-sm">
        Your score has been sent to your teacher. Your teacher will go over the
        answers with the class.
      </p>
      {again.error && (
        <p className="mt-3 text-sm text-rose-600">{again.error.message}</p>
      )}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {sample && (
          <button
            type="button"
            onClick={() => again.mutate({ assessmentId })}
            disabled={again.isPending}
            className="bg-brand rounded-xl px-5 py-2.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50"
          >
            {again.isPending ? "Starting…" : "Take it again (sample student)"}
          </button>
        )}
        <Link
          href={courseHref}
          className="border-line bg-surface text-ink hover:bg-canvas rounded-xl border px-4 py-2.5 text-sm font-semibold"
        >
          Back to the course
        </Link>
      </div>
    </Card>
  );
}
