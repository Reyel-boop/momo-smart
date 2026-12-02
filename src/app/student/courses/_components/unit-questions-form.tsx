"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { Card } from "~/app/_components/ui";
import { SponsorCard } from "~/app/student/_components/sponsor-card";
import {
  answerUnitQuestion,
  openNextUnitQuestion,
  reportUnitQuizFocusLoss,
  startUnitQuestions,
} from "../actions";

type Option = { id: string; label: string; text: string };

/**
 * What the focus-mode screen needs from a question set: a unit's questions
 * (Courses) or a CB-NAT practice test. Before a try is finished only the
 * open question is sent, without its answer; the review has them all.
 */
export type QuizView = {
  id: string;
  questionCount: number;
  questionSeconds: number;
  maxAttempts: number;
  triesLeft: number;
  totalPoints: number;
  running: {
    id: string;
    attempt: number;
    answeredCount: number;
    score: number;
    focusLosses: number;
    /** Seconds until the next question may open (0 when it can). */
    nextOpensIn: number;
    current: {
      number: number;
      secondsLeft: number;
      question: { id: string; prompt: string; options: Option[] } | null;
    } | null;
  } | null;
  latest: {
    attempt: number;
    totalScore: number | null;
    focusLosses: number;
    responses: {
      questionId: string;
      selectedOptionIds: string[];
      isCorrect: boolean | null;
    }[];
    /** Stars from this try and in all (Courses only). */
    newStars?: number;
    totalStars?: number;
  } | null;
  questions: {
    id: string;
    order: number;
    prompt: string;
    explanation: string | null;
    options: (Option & { isCorrect: boolean })[];
  }[];
};

type Choice = { label: string; text: string } | null;

export type QuizFeedback = {
  isCorrect: boolean;
  timedOut: boolean;
  chosen: Choice;
  correct: Choice;
  explanation: string | null;
  finished: boolean;
  score: number;
  totalPoints: number;
};

type Result<T> = ({ ok: true } & T) | { ok: false; error: string };

/** The server actions behind a question set. */
export type QuizActions = {
  start: (quizId: string) => Promise<Result<{ attemptId: string }>>;
  open: (attemptId: string) => Promise<Result<object>>;
  answer: (
    attemptId: string,
    questionId: string,
    optionId: string | null,
  ) => Promise<Result<{ feedback: QuizFeedback }>>;
  focusLoss: (attemptId: string) => Promise<void>;
};

const UNIT_ACTIONS: QuizActions = {
  start: startUnitQuestions,
  open: openNextUnitQuestion,
  answer: answerUnitQuestion,
  focusLoss: reportUnitQuizFocusLoss,
};

type Running = NonNullable<QuizView["running"]>;
type OpenQuestion = NonNullable<NonNullable<Running["current"]>["question"]>;

const mmss = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** A question's time limit in words: "30 seconds", "2 minutes". */
const timeLabel = (seconds: number) =>
  seconds < 60
    ? `${seconds} seconds`
    : `${seconds / 60} minute${seconds === 60 ? "" : "s"}`;

/**
 * A question set in focus mode: one question at a time on a full-screen
 * panel with a per-question clock (kept by the server, so reloading does not
 * reset it). Every answer — right, wrong or timed out — is followed at once
 * by the verdict, the correct answer and the rationale; the next question
 * opens only when the clock is up, so the time left goes to the
 * rationale. After a try, the whole try can be reviewed.
 */
export function UnitQuestionsForm({
  quiz,
  courseHref,
  backLabel = "Back to the course",
  actions = UNIT_ACTIONS,
  practice = false,
  exam = false,
}: {
  quiz: QuizView;
  courseHref: string;
  backLabel?: string;
  actions?: QuizActions;
  /** A Reviewer: unlimited tries and no waiting between questions. */
  practice?: boolean;
  /** An Exam: no answers shown until the end; time up skips the item. */
  exam?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const start = () => {
    setError(null);
    startTransition(async () => {
      const result = await actions.start(quiz.id);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  };

  if (quiz.running) {
    return (
      <FocusMode
        key={`${quiz.running.id}-${quiz.running.answeredCount}`}
        running={quiz.running}
        total={quiz.questionCount}
        questionSeconds={quiz.questionSeconds}
        actions={actions}
        practice={practice}
        exam={exam}
      />
    );
  }

  if (!quiz.latest) {
    return (
      <Card className="p-6">
        <h2 className="text-ink text-lg font-extrabold">Before you start</h2>
        <Rules quiz={quiz} practice={practice} exam={exam} />
        {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
        <button
          type="button"
          onClick={start}
          disabled={pending || quiz.triesLeft === 0}
          className="bg-brand mt-5 rounded-xl px-5 py-3 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "Starting…" : "Start — Question 1"}
        </button>
      </Card>
    );
  }

  return (
    <Review
      quiz={quiz}
      latest={quiz.latest}
      courseHref={courseHref}
      backLabel={backLabel}
      onRetry={start}
      pending={pending}
      error={error}
      practice={practice}
    />
  );
}

function Rules({
  quiz,
  practice,
  exam,
}: {
  quiz: QuizView;
  practice: boolean;
  exam: boolean;
}) {
  if (exam) {
    return (
      <ul className="text-muted mt-3 list-disc space-y-1.5 pl-5 text-sm">
        <li>
          {quiz.questionCount} questions, shown <b>one at a time</b>. You
          can&apos;t go back to a question.
        </li>
        <li>
          Each question gets only <b>{quiz.questionSeconds} seconds</b>. If time
          runs out, the question is <b>skipped</b> and counts as wrong.
        </li>
        <li>
          After you answer, the next question opens right away. Your score and
          the answers are shown at the end.
        </li>
        <li>
          Stay on this screen. Leaving it (another tab or app) is recorded and
          your teacher can see it.
        </li>
        <li>
          {quiz.maxAttempts > 1
            ? "Sample student: you can take it again as many times as you like."
            : "You have one try, so be ready before you start."}
        </li>
      </ul>
    );
  }
  if (practice) {
    return (
      <ul className="text-muted mt-3 list-disc space-y-1.5 pl-5 text-sm">
        <li>
          {quiz.questionCount} questions, shown <b>one at a time</b>, in a new
          order every try.
        </li>
        <li>
          Each question gets <b>{timeLabel(quiz.questionSeconds)}</b>. If time
          runs out, it counts as wrong.
        </li>
        <li>
          After each answer you see right away whether you got it, the correct
          answer and <b>why</b>. Then go on to the next one when you&apos;re
          ready.
        </li>
        <li>
          Practice as many times as you like. Your <b>best score</b> is saved.
        </li>
      </ul>
    );
  }
  return (
    <ul className="text-muted mt-3 list-disc space-y-1.5 pl-5 text-sm">
      <li>
        {quiz.questionCount} questions, shown <b>one at a time</b>. You
        can&apos;t go back to a question once it&apos;s answered.
      </li>
      <li>
        Each question gets <b>{timeLabel(quiz.questionSeconds)}</b>. You can
        answer early, but the next question opens only when the{" "}
        {timeLabel(quiz.questionSeconds)} are up — use the time to read the
        rationale. If time runs out, the question counts as wrong.
      </li>
      <li>
        After each answer you see right away whether you got it, the correct
        answer and the rationale.
      </li>
      <li>
        Stay on this screen. Leaving it (another tab or app) is recorded and
        your teacher can see it.
      </li>
      <li>
        {quiz.maxAttempts === 1
          ? "You have one try, so take your time and read carefully."
          : `${quiz.triesLeft} of ${quiz.maxAttempts} tries left. Your best score counts.`}
      </li>
    </ul>
  );
}

/** Seconds left until `until` (ms), ticking while it's in the future. */
function useSecondsUntil(until: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (until <= Date.now()) return;
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= until) clearInterval(timer);
    }, 250);
    return () => clearInterval(timer);
  }, [until]);
  return Math.max(0, Math.ceil((until - now) / 1000));
}

/** The full-screen panel for a running try. */
function FocusMode({
  running,
  total,
  questionSeconds,
  actions,
  practice,
  exam,
}: {
  running: Running;
  total: number;
  questionSeconds: number;
  actions: QuizActions;
  practice: boolean;
  exam: boolean;
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<QuizFeedback | null>(null);
  const [focusLosses, setFocusLosses] = useState(running.focusLosses);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // Exam: after an answer (or time up) the next question opens by itself.
  const [advancing, setAdvancing] = useState<"next" | "finish" | null>(null);
  // The next question opens when the answered one's time is up.
  const [lockUntil, setLockUntil] = useState(
    () => Date.now() + running.nextOpensIn * 1000,
  );
  const locked = useSecondsUntil(lockUntil);
  const current = running.current;
  const questionOpen = Boolean(current?.question) && !feedback;

  // Leaving the screen while a question is open is reported to the teacher.
  useEffect(() => {
    // Practice (a Reviewer) is not watched.
    if (!questionOpen || practice) return;
    const onHide = () => {
      if (document.visibilityState !== "hidden") return;
      setFocusLosses((n) => n + 1);
      void actions.focusLoss(running.id);
    };
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [questionOpen, practice, running.id, actions]);

  const openNext = () => {
    setError(null);
    startTransition(async () => {
      const result = await actions.open(running.id);
      if (!result.ok) setError(result.error);
      router.refresh();
    });
  };

  const number = current?.number ?? total;
  return (
    <div className="bg-canvas fixed inset-0 z-50 overflow-y-auto">
      <div className="mx-auto flex min-h-full max-w-2xl flex-col px-4 py-8">
        <div className="flex items-center justify-between gap-3">
          <p className="text-muted text-xs font-bold tracking-wide uppercase">
            Focus mode · Try {running.attempt}
          </p>
          <p className="text-muted text-xs font-semibold">
            {exam
              ? `Answered: ${running.answeredCount + (advancing ? 1 : 0)} of ${total}`
              : `Correct so far: ${running.score + (feedback?.isCorrect ? 1 : 0)} of ${running.answeredCount + (feedback ? 1 : 0)}`}
          </p>
        </div>
        <ol className="mt-3 flex gap-1.5" aria-label="Progress">
          {Array.from({ length: total }, (_, i) => (
            <li
              key={i}
              className={`h-1.5 flex-1 rounded-full ${
                i < number - 1 || (i === number - 1 && (feedback ?? advancing))
                  ? "bg-brand"
                  : i === number - 1
                    ? "bg-brand/40"
                    : "bg-line"
              }`}
            />
          ))}
        </ol>
        {focusLosses > 0 && (
          <p
            role="status"
            className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800"
          >
            You left the quiz screen {focusLosses} time
            {focusLosses === 1 ? "" : "s"}. Your teacher can see this.
          </p>
        )}

        <div className="my-auto py-6">
          {advancing ? (
            <Card className="p-6 text-center">
              <p className="text-ink text-lg font-bold">
                {advancing === "finish"
                  ? "Done! Getting your score…"
                  : "Saved. Next question…"}
              </p>
            </Card>
          ) : feedback ? (
            <FeedbackCard
              feedback={feedback}
              number={number}
              total={total}
              pending={pending}
              locked={feedback.finished ? 0 : locked}
              onNext={feedback.finished ? () => router.refresh() : openNext}
            />
          ) : current?.question ? (
            <QuestionCard
              key={current.question.id}
              attemptId={running.id}
              question={current.question}
              number={number}
              total={total}
              secondsLeft={current.secondsLeft}
              questionSeconds={questionSeconds}
              answer={actions.answer}
              onAnswered={(result, deadline) => {
                if (exam) {
                  // No answers during the Exam: straight on to the next one.
                  setAdvancing(result.finished ? "finish" : "next");
                  if (result.finished) router.refresh();
                  else openNext();
                  return;
                }
                // Practice: the next question opens right away.
                if (!practice) setLockUntil(deadline);
                setFeedback(result);
              }}
            />
          ) : (
            <Card className="p-6 text-center">
              <p className="text-muted text-xs font-bold tracking-wide uppercase">
                Question {number} of {total}
              </p>
              <p className="text-ink mt-2 text-lg font-bold">
                {locked > 0
                  ? `The next question opens in ${mmss(locked)}, when the last one's ${timeLabel(questionSeconds)} are up.`
                  : `Ready? The ${timeLabel(questionSeconds)} clock starts when you open the question.`}
              </p>
              <button
                type="button"
                onClick={openNext}
                disabled={pending || locked > 0}
                className="bg-brand mt-5 rounded-xl px-5 py-3 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50"
              >
                {pending
                  ? "Opening…"
                  : locked > 0
                    ? `Opens in ${mmss(locked)}`
                    : "Show question"}
              </button>
            </Card>
          )}
          {error && (
            <p role="alert" className="mt-3 text-center text-sm text-rose-600">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/** The open question with its countdown. */
function QuestionCard({
  attemptId,
  question,
  number,
  total,
  secondsLeft,
  questionSeconds,
  answer,
  onAnswered,
}: {
  attemptId: string;
  question: OpenQuestion;
  number: number;
  total: number;
  secondsLeft: number;
  questionSeconds: number;
  answer: QuizActions["answer"];
  /** The verdict, and when this question's time is up (ms). */
  onAnswered: (feedback: QuizFeedback, deadline: number) => void;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const deadline = useRef(Date.now() + secondsLeft * 1000);
  const [left, setLeft] = useState(secondsLeft);
  const sent = useRef(false);
  const chosenRef = useRef(chosen);
  chosenRef.current = chosen;

  const send = (optionId: string | null) => {
    if (sent.current) return;
    sent.current = true;
    setError(null);
    startTransition(async () => {
      const result = await answer(attemptId, question.id, optionId);
      if (result.ok) {
        onAnswered(result.feedback, deadline.current);
      } else {
        sent.current = false;
        setError(result.error);
      }
    });
  };
  const sendRef = useRef(send);
  sendRef.current = send;

  // Counts down from the server's deadline; at zero, whatever is selected
  // (or nothing) is sent.
  useEffect(() => {
    const tick = () => {
      const remaining = Math.max(
        0,
        Math.ceil((deadline.current - Date.now()) / 1000),
      );
      setLeft(remaining);
      if (remaining === 0) sendRef.current(chosenRef.current);
    };
    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, []);

  const urgent = left <= Math.min(20, Math.ceil(questionSeconds / 3));
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-muted text-xs font-bold tracking-wide uppercase">
          Question {number} of {total}
        </p>
        <p
          role="timer"
          aria-live={urgent ? "assertive" : "off"}
          className={`rounded-lg px-3 py-1 font-mono text-lg font-extrabold tabular-nums ${
            urgent ? "bg-rose-100 text-rose-700" : "bg-canvas text-ink"
          }`}
        >
          {mmss(left)}
        </p>
      </div>
      <div className="bg-line mt-3 h-1 overflow-hidden rounded-full">
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${urgent ? "bg-rose-500" : "bg-brand"}`}
          style={{ width: `${(left / questionSeconds) * 100}%` }}
        />
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (chosen) send(chosen);
        }}
      >
        <fieldset disabled={pending || left === 0}>
          <legend className="sr-only">Question {number}</legend>
          <Prompt text={question.prompt} />
          <div className="mt-4 grid gap-2">
            {question.options.map((option) => {
              const checked = chosen === option.id;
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
                    name="answer"
                    value={option.id}
                    checked={checked}
                    onChange={() => setChosen(option.id)}
                    className="accent-brand mt-0.5"
                  />
                  <span>
                    <span className="font-bold">{option.label}.</span>{" "}
                    {option.text}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        {error && <p className="mt-3 text-sm text-rose-600">{error}</p>}
        <button
          type="submit"
          disabled={!chosen || pending || left === 0}
          className="bg-brand mt-5 w-full rounded-xl px-5 py-3 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Checking…" : left === 0 ? "Time's up" : "Submit answer"}
        </button>
      </form>
    </Card>
  );
}

/**
 * Shown right after each answer: verdict, correct answer, rationale. The
 * next question stays locked until this question's time is up.
 */
function FeedbackCard({
  feedback,
  number,
  total,
  pending,
  locked,
  onNext,
}: {
  feedback: QuizFeedback;
  number: number;
  total: number;
  pending: boolean;
  /** Seconds until the next question may open. */
  locked: number;
  onNext: () => void;
}) {
  return (
    <Card className="p-6">
      <p className="text-muted text-xs font-bold tracking-wide uppercase">
        Question {number} of {total}
      </p>
      <p
        className={`mt-2 text-2xl font-extrabold ${feedback.isCorrect ? "text-emerald-600" : "text-rose-600"}`}
      >
        {feedback.isCorrect
          ? "✓ Correct!"
          : feedback.timedOut
            ? "⏱ Time's up"
            : "✗ Wrong"}
      </p>
      <Rationale
        correct={feedback.isCorrect}
        timedOut={feedback.timedOut}
        chosen={feedback.chosen}
        answer={feedback.correct}
        explanation={feedback.explanation}
      />
      {feedback.finished && (
        <p className="text-ink mt-4 text-sm font-semibold">
          That was the last question. Your score: {feedback.score}/
          {feedback.totalPoints}
        </p>
      )}
      <button
        type="button"
        onClick={onNext}
        disabled={pending || locked > 0}
        autoFocus
        className="bg-navy hover:bg-navy-deep mt-5 w-full rounded-xl px-5 py-3 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending
          ? "Opening…"
          : feedback.finished
            ? "See my results"
            : locked > 0
              ? `Next question opens in ${mmss(locked)}`
              : `Next question (${number + 1} of ${total}) — the clock starts`}
      </button>
      {locked > 0 && !pending && (
        <p className="text-muted mt-2 text-center text-xs">
          Read the rationale while you wait — the next question opens when this
          question&apos;s time is up.
        </p>
      )}
    </Card>
  );
}

/** Review of the last finished try, every question with its rationale. */
function Review({
  quiz,
  latest,
  courseHref,
  backLabel,
  onRetry,
  pending,
  error,
  practice,
}: {
  quiz: QuizView;
  latest: NonNullable<QuizView["latest"]>;
  courseHref: string;
  backLabel: string;
  onRetry: () => void;
  pending: boolean;
  error: string | null;
  practice: boolean;
}) {
  const score = latest.totalScore ?? 0;
  const perfect = score >= quiz.totalPoints;
  const responses = new Map(latest.responses.map((r) => [r.questionId, r]));

  return (
    <div className="space-y-4">
      <Card
        className={`p-5 ${perfect ? "border-emerald-200 bg-emerald-50" : ""}`}
      >
        <p className="text-muted text-[11px] font-bold tracking-wide uppercase">
          Try {latest.attempt}
          {practice ? "" : ` of ${quiz.maxAttempts}`}
        </p>
        <p className="text-ink mt-1 text-3xl font-extrabold">
          {score}/{quiz.totalPoints}
          <span className="text-muted ml-2 text-base font-semibold">
            {perfect
              ? "Perfect! Great job."
              : score / quiz.totalPoints >= 0.6
                ? "Good work."
                : quiz.triesLeft > 0
                  ? "Review the discussion and try again."
                  : "Read the answers below to learn from your mistakes."}
          </span>
        </p>
        {latest.newStars !== undefined && (
          <p className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm font-bold text-amber-800">
            <span aria-hidden="true">⭐</span>
            {latest.newStars > 0
              ? `+${latest.newStars} Star${latest.newStars === 1 ? "" : "s"} earned this try`
              : "No new stars this try"}
            <span className="font-semibold text-amber-700">
              · {latest.totalStars} of {quiz.totalPoints} stars from this unit
            </span>
          </p>
        )}
        {latest.focusLosses > 0 && (
          <p className="mt-1 text-xs font-semibold text-amber-700">
            You left the quiz screen {latest.focusLosses} time
            {latest.focusLosses === 1 ? "" : "s"} during this try.
          </p>
        )}
        {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {quiz.triesLeft > 0 && (practice || !perfect) && (
            <button
              type="button"
              onClick={onRetry}
              disabled={pending}
              className="bg-brand rounded-xl px-4 py-2.5 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50"
            >
              {pending
                ? "Starting…"
                : practice
                  ? "Practice again"
                  : `Try again (${quiz.triesLeft} left)`}
            </button>
          )}
          <Link
            href={courseHref}
            className="border-line bg-surface text-ink hover:bg-canvas rounded-xl border px-4 py-2.5 text-sm font-semibold"
          >
            {backLabel}
          </Link>
        </div>
      </Card>

      {/* after the try is finished only: never during questions or the timer */}
      <SponsorCard />

      <ol className="space-y-3">
        {quiz.questions.map((question) => {
          const response = responses.get(question.id);
          const chosenId = response?.selectedOptionIds[0];
          const chosen = question.options.find((o) => o.id === chosenId);
          const answer = question.options.find((o) => o.isCorrect);
          return (
            <li key={question.id}>
              <Card className="p-5">
                <p className="text-muted text-xs font-bold">
                  Question {question.order}
                </p>
                <Prompt text={question.prompt} small />
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {question.options.map((option) => {
                    const isChosen = option.id === chosenId;
                    const tone = option.isCorrect
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                      : isChosen
                        ? "border-rose-300 bg-rose-50 text-rose-800"
                        : "border-line text-muted";
                    return (
                      <li
                        key={option.id}
                        className={`rounded-xl border px-3 py-2 text-sm ${tone}`}
                      >
                        <span className="font-bold">{option.label}.</span>{" "}
                        {option.text}
                        {isChosen && (
                          <span className="ml-1 text-xs font-bold">
                            (your answer)
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <Rationale
                  correct={response?.isCorrect === true}
                  timedOut={!chosen}
                  chosen={chosen ?? null}
                  answer={answer ?? null}
                  explanation={question.explanation}
                />
              </Card>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * A question's text. When it starts with a reading passage (paragraphs
 * separated by a blank line), the passage is shown in a box in normal type
 * and only the question itself in bold.
 */
function Prompt({ text, small = false }: { text: string; small?: boolean }) {
  const parts = text.split(/\n\s*\n/);
  const ask = parts.pop() ?? text;
  return (
    <div className={small ? "mt-1" : "mt-5"}>
      {parts.length > 0 && (
        <div className="border-line bg-canvas text-ink mb-3 space-y-2 rounded-xl border px-4 py-3 text-sm leading-relaxed whitespace-pre-line">
          {parts.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      )}
      <p
        className={`text-ink font-bold whitespace-pre-line ${small ? "text-sm" : "text-lg"}`}
      >
        {ask}
      </p>
    </div>
  );
}

/** The explanation shown for every answered question, right or wrong. */
function Rationale({
  correct,
  timedOut,
  chosen,
  answer,
  explanation,
}: {
  correct: boolean;
  timedOut: boolean;
  chosen: Choice;
  answer: Choice;
  explanation: string | null;
}) {
  return (
    <div
      className={`mt-3 rounded-xl border px-4 py-3 text-sm ${
        correct
          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
          : "border-rose-200 bg-rose-50 text-rose-900"
      }`}
    >
      <p className="font-bold">
        {correct && chosen
          ? `Correct! ${chosen.label}. ${chosen.text} is the right answer.`
          : timedOut || !chosen
            ? "No answer was given in time."
            : `Not quite. You chose ${chosen.label}. ${chosen.text}`}
      </p>
      {!correct && answer && (
        <p className="mt-1 font-semibold">
          The correct answer is {answer.label}. {answer.text}
        </p>
      )}
      {explanation && (
        <p className="mt-1.5">
          <span className="font-bold">Rationale: </span>
          {explanation}
        </p>
      )}
    </div>
  );
}
