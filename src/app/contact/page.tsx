import { type Metadata } from "next";
import Link from "next/link";

import { PublicShell } from "~/app/_components/public-shell";
import { env } from "~/env";

export const metadata: Metadata = {
  title: "Contact · Momo Smart",
  description:
    "How to reach Momo Smart: questions, school sign-ups, account help and privacy requests.",
  alternates: { canonical: "/contact" },
};

/** How to reach Momo. */
export default function ContactPage() {
  const email = env.SUPPORT_EMAIL;
  const topics = [
    {
      title: "Schools and teachers",
      text: "Want Momo for your class or school? Tell us your school, grade levels and how many classes.",
    },
    {
      title: "Account help",
      text: "Can't sign in? Your school's Momo admin can reset your password right away. You can also write to us.",
    },
    {
      title: "Lessons and corrections",
      text: "Found a mistake in a free lesson? Send the lesson's title and what should be fixed.",
    },
    {
      title: "Privacy requests",
      text: "To see, correct or delete personal data, write to us. See the Privacy Policy for details.",
    },
  ];
  return (
    <PublicShell ads={false}>
      <main className="px-4 py-10">
        <article className="border-line bg-surface shadow-card mx-auto max-w-3xl space-y-7 rounded-2xl border p-6 sm:p-8">
          <header>
            <h1 className="text-ink text-3xl font-extrabold tracking-tight">
              Contact us
            </h1>
            <p className="text-muted mt-2 text-[15px] leading-relaxed">
              Momo Smart is made in the Philippines for Philippine schools. We
              read every message and usually reply within two school days.
            </p>
          </header>

          {email && (
            <div className="bg-brand-soft rounded-2xl p-5">
              <p className="text-ink text-sm font-bold">Email</p>
              <a
                href={`mailto:${email}`}
                className="text-brand text-xl font-extrabold break-all hover:underline"
              >
                {email}
              </a>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {topics.map((t) => (
              <section
                key={t.title}
                className="border-line rounded-xl border p-4"
              >
                <h2 className="text-ink font-extrabold">{t.title}</h2>
                <p className="text-muted mt-1 text-sm leading-relaxed">
                  {t.text}
                </p>
              </section>
            ))}
          </div>

          <p className="text-muted text-sm">
            More about us on the{" "}
            <Link href="/about" className="text-brand font-semibold">
              About
            </Link>{" "}
            page. How we handle data:{" "}
            <Link href="/privacy" className="text-brand font-semibold">
              Privacy Policy
            </Link>
            .
          </p>
        </article>
      </main>
    </PublicShell>
  );
}
