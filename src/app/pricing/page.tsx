import { type Metadata } from "next";
import Link from "next/link";

import { CheckIcon } from "~/app/_components/icons";
import { PublicShell } from "~/app/_components/public-shell";
import { env } from "~/env";

export const metadata: Metadata = {
  title: "Pricing · Momo Smart",
  description:
    "Grades, SF2 and report cards done for you. Momo Smart is free for one class. Founding teachers get Teacher Pro for ₱499 for the whole school year.",
  alternates: { canonical: "/pricing" },
};

type Plan = {
  name: string;
  price: string;
  per: string;
  note?: string;
  blurb: string;
  features: string[];
  cta: { label: string; href: string };
  featured?: boolean;
};

/** GCash number for plan payments. */
const GCASH = "0951 779 5759";

const contact = (subject: string) =>
  env.SUPPORT_EMAIL
    ? `mailto:${env.SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`
    : "/signup?role=teacher";

const PLANS: Plan[] = [
  {
    name: "Free",
    price: "₱0",
    per: "forever",
    blurb: "Use Momo free with one class. No payment, no time limit.",
    features: [
      "1 class",
      "Every lesson in the library",
      "Unit Questions with automatic checking",
      "Learning games",
      "Gradebook",
    ],
    cta: { label: "Start free", href: "/signup?role=teacher" },
  },
  {
    name: "Teacher Pro",
    price: "₱99",
    per: "a month",
    note: "or ₱999 a school year (2 months free)",
    blurb: "For teachers with several classes who want grades done for them.",
    features: [
      "Unlimited classes",
      "Everything in Free",
      "Automatic DepEd grades for every subject (DO 015, s. 2026)",
      "Report cards per student",
      "Quizzes for every lesson, plus Exams and Reviewers",
      "Attendance and reminders",
      "Priority help",
    ],
    cta: {
      label: "Subscribe to Pro",
      href: contact("Momo Teacher Pro subscription"),
    },
    featured: true,
  },
  {
    name: "Teacher Pro+",
    price: "₱299",
    per: "a month",
    note: "or ₱2,990 a school year (2 months free)",
    blurb:
      "For class advisers: QR attendance, parent texts and School Form 2 done for you.",
    features: [
      "Everything in Teacher Pro",
      "QR attendance for your advisory class",
      "School Form 2 (SF2) made automatically, ready to print",
      "Texts parents when learners arrive or are absent, from your own Android phone (uses your load)",
      "Absence alerts: 5 days absent in a row",
    ],
    cta: {
      label: "Subscribe to Pro+",
      href: contact("Momo Teacher Pro+ subscription"),
    },
  },
  {
    name: "School",
    price: "₱1,000",
    per: "per teacher, a school year",
    note: "for 10 teachers or more",
    blurb: "Teacher Pro+ for the whole faculty, set up for you.",
    features: [
      "Teacher Pro+ for every teacher",
      "School admin account",
      "Classes and students set up for you",
      "Password resets and account help",
      "Training session for teachers",
    ],
    cta: { label: "Ask about School", href: contact("Momo for our school") },
  },
];

const FAQ: Array<{ q: string; a: string }> = [
  {
    q: "Do students pay anything?",
    a: "No. Students never pay. Plans are for teachers and schools only, and students use Momo free in every plan.",
  },
  {
    q: "How do I subscribe?",
    a: "Sign up free first. When you want Pro, tap Subscribe to Pro and tell us monthly or yearly. Send the payment by GCash to 0951 779 5759, then send us the receipt and your Momo email. We turn on Pro for your account the same day.",
  },
  {
    q: "Can I cancel?",
    a: "Yes, anytime. You simply don't renew. Your account goes back to the Free plan and keeps working.",
  },
  {
    q: "What happens to my classes if I stop paying?",
    a: "Nothing is deleted. Your classes, lessons and grades stay; only adding classes beyond the Free plan pauses until you subscribe again.",
  },
  {
    q: "Are the lessons free for everyone?",
    a: "Yes. All lessons in the free lesson library can be read by anyone, with no account.",
  },
];

export default function PricingPage() {
  return (
    <PublicShell ads={false}>
      <main className="px-4 py-12 sm:py-16">
        <header className="mx-auto max-w-2xl text-center">
          <h1 className="text-ink text-3xl font-extrabold tracking-tight sm:text-4xl">
            Grades, SF2 and report cards, done for you.
          </h1>
          <p className="text-muted mt-3 text-[15px] leading-relaxed sm:text-base">
            Type the scores once. Momo computes the DepEd grades, fills School
            Form 2 and prints the report cards. Free for one class. Students
            never pay.
          </p>
        </header>

        <section className="border-brand bg-brand-soft mx-auto mt-8 flex max-w-3xl flex-col items-center gap-3 rounded-2xl border-2 p-5 text-center sm:flex-row sm:text-left">
          <div className="flex-1">
            <p className="text-brand text-xs font-extrabold tracking-wider uppercase">
              Founding teacher offer
            </p>
            <p className="text-ink mt-1 text-lg font-extrabold">
              Teacher Pro for ₱499 for the whole school year
            </p>
            <p className="text-muted text-sm">
              For the first 20 teachers only. Send ₱499 by GCash to{" "}
              <b className="text-ink">{GCASH}</b>, then send us the receipt and
              your Momo email. We turn on Pro the same day.
            </p>
          </div>
          <a
            href={contact("Momo founding teacher offer (₱499)")}
            className="bg-navy hover:bg-navy-deep shrink-0 rounded-xl px-5 py-3 text-sm font-bold text-white"
          >
            Claim the ₱499 offer
          </a>
        </section>

        <div className="mx-auto mt-10 grid max-w-6xl gap-5 md:grid-cols-2 xl:grid-cols-4">
          {PLANS.map((plan) => (
            <section
              key={plan.name}
              className={`bg-surface shadow-card flex flex-col rounded-2xl border p-6 ${
                plan.featured
                  ? "border-brand ring-brand/15 ring-4"
                  : "border-line"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-ink text-lg font-extrabold">{plan.name}</h2>
                {plan.featured && (
                  <span className="bg-brand-soft text-brand rounded-full px-2.5 py-1 text-[11px] font-bold">
                    Most popular
                  </span>
                )}
              </div>
              <p className="mt-3">
                <span className="text-ink text-4xl font-black tracking-tight">
                  {plan.price}
                </span>
                <span className="text-muted ml-1 text-sm font-semibold">
                  {plan.per}
                </span>
              </p>
              {plan.note && (
                <p className="text-brand mt-1 text-sm font-semibold">
                  {plan.note}
                </p>
              )}
              <p className="text-muted mt-3 text-sm leading-relaxed">
                {plan.blurb}
              </p>
              <ul className="mt-5 flex-1 space-y-2.5">
                {plan.features.map((f) => (
                  <li
                    key={f}
                    className="text-ink flex items-start gap-2 text-sm"
                  >
                    <CheckIcon className="text-brand mt-0.5 size-4 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <a
                href={plan.cta.href}
                className={`mt-6 block rounded-xl px-4 py-3 text-center text-sm font-bold transition ${
                  plan.featured
                    ? "bg-navy hover:bg-navy-deep text-white"
                    : "border-line text-ink hover:border-brand hover:bg-brand-soft border"
                }`}
              >
                {plan.cta.label}
              </a>
            </section>
          ))}
        </div>

        <p className="text-muted mx-auto mt-6 max-w-2xl text-center text-sm">
          Prices are in Philippine pesos. GCash:{" "}
          <b className="text-ink">{GCASH}</b>. After paying, send the receipt
          and your Momo email, and we turn on your plan the same day.
        </p>

        <section className="mx-auto mt-14 max-w-3xl">
          <h2 className="text-ink text-center text-2xl font-extrabold">
            Questions
          </h2>
          <dl className="mt-6 space-y-3">
            {FAQ.map((item) => (
              <div
                key={item.q}
                className="border-line bg-surface rounded-2xl border p-5"
              >
                <dt className="text-ink font-bold">{item.q}</dt>
                <dd className="text-muted mt-1.5 text-sm leading-relaxed">
                  {item.a}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-muted mt-8 text-center text-sm">
            Not sure yet?{" "}
            <Link
              href="/demo"
              className="text-brand font-semibold hover:underline"
            >
              Try the demo
            </Link>{" "}
            or{" "}
            <Link
              href="/learn"
              className="text-brand font-semibold hover:underline"
            >
              read the free lessons
            </Link>
            .
          </p>
        </section>
      </main>
    </PublicShell>
  );
}
