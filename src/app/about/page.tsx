import { type Metadata } from "next";
import Link from "next/link";

import { PublicShell } from "~/app/_components/public-shell";
import { env } from "~/env";
import { LEARN_SUBJECTS, LEARN_TOTAL } from "~/server/learn";

export const metadata: Metadata = {
  title: "About Momo Smart",
  description:
    "Momo Smart is a learning platform made for Philippine public high schools: free lessons, quizzes, games, grades and attendance in one place.",
  alternates: { canonical: "/about" },
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-ink text-lg font-extrabold">{title}</h2>
      <div className="text-muted space-y-2 text-[15px] leading-relaxed">{children}</div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <PublicShell>
      <main className="px-4 py-10">
        <article className="border-line bg-surface shadow-card mx-auto max-w-3xl space-y-7 rounded-2xl border p-6 sm:p-8">
          <header>
            <h1 className="text-ink text-3xl font-extrabold tracking-tight">About Momo Smart</h1>
            <p className="text-muted mt-2 text-[15px] leading-relaxed">
              Momo Smart is an online learning platform made in the Philippines
              for Philippine public high schools. It puts a class&apos;s
              lessons, quizzes, games, grades and attendance in one place, and
              it works on the phones, tablets and old computers that students
              and teachers actually have.
            </p>
          </header>

          <Section title="Free lessons for everyone">
            <p>
              The{" "}
              <Link href="/learn" className="text-brand font-semibold hover:underline">
                free lesson library
              </Link>{" "}
              has {LEARN_TOTAL} lessons in {LEARN_SUBJECTS.length} subjects:
              Grade 10 Mathematics, Science, English, Filipino and Araling
              Panlipunan, and Technology and Livelihood Education (TLE) from
              Grade 7 to Grade 11, including Computer Programming,
              Telecommunications, Cookery, Bakery Operations, Agriculture and
              Fishery Arts, and Industrial Arts.
            </p>
            <p>
              Each lesson follows the DepEd learning competencies and has a
              written lecture with worked examples, a short summary and
              self-check questions. Anyone can read them without an account.
            </p>
          </Section>

          <Section title="For teachers">
            <p>
              Inside Momo, teachers get each lesson with Unit Questions, live
              quiz games for the classroom, assignments with due dates, an
              automatic gradebook, attendance and reminders. Classes are set up
              by the school, so every student sees only their own class.
            </p>
          </Section>

          <Section title="For students">
            <p>
              Students see what is due next, read the lesson, answer the
              questions and get their scores right away. Games and the
              classroom race make review time something to look forward to.
            </p>
          </Section>

          <Section title="Safe for students">
            <p>
              Momo is used by learners who are minors, so it collects only what
              a class needs and never sells personal information. Inside a
              class, ads can appear only on the results screen after a set of
              Unit Questions, never during lessons, quizzes or games, and they
              are never personalized. Read the{" "}
              <Link href="/privacy" className="text-brand font-semibold hover:underline">
                Privacy Policy
              </Link>{" "}
              for the details.
            </p>
          </Section>

          <Section title="Contact">
            <p>
              Schools and teachers who want to use Momo can{" "}
              <Link href="/demo" className="text-brand font-semibold hover:underline">
                try the demo
              </Link>
              {env.SUPPORT_EMAIL ? (
                <>
                  {" "}or write to{" "}
                  <a href={`mailto:${env.SUPPORT_EMAIL}`} className="text-brand font-semibold hover:underline">
                    {env.SUPPORT_EMAIL}
                  </a>
                </>
              ) : null}
              .
            </p>
          </Section>
        </article>
      </main>
    </PublicShell>
  );
}
