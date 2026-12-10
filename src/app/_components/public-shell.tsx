import Link from "next/link";

import { Wordmark } from "~/app/_components/brand";

/**
 * Header and footer of Momo's public pages (free lessons, About), which
 * anyone can read without an account.
 *
 * The AdSense script is loaded here and on the home page only — never on
 * student or teacher pages. Auto ads are OFF in AdSense, so no ad shows until
 * an ad unit is placed on purpose.
 */
const MENU = [
  { href: "/learn", label: "Free lessons" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
];

export function PublicShell({
  children,
  ads = true,
}: {
  children: React.ReactNode;
  /** Load the AdSense script: only on pages with real content. */
  ads?: boolean;
}) {
  return (
    <div className="bg-canvas flex min-h-screen flex-col">
      <header className="border-line/80 bg-surface/85 sticky top-0 z-20 border-b backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6 sm:py-4">
          <Wordmark label="Learning Management" />
          <nav
            aria-label="Main menu"
            className="text-muted flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-semibold sm:gap-x-6"
          >
            {MENU.map((m) => (
              <Link
                key={m.href}
                href={m.href}
                className="hover:text-ink transition"
              >
                {m.label}
              </Link>
            ))}
            <Link
              href="/login"
              className="bg-navy hover:bg-navy-deep rounded-xl px-4 py-2 text-white transition"
            >
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <div className="flex-1">{children}</div>

      {ads && (
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6178294686827980"
          crossOrigin="anonymous"
        />
      )}
      <PublicFooter />
    </div>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-line bg-surface border-t">
      <div className="text-muted mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm sm:flex-row">
        <Wordmark href={null} />
        <p className="max-w-md text-center sm:text-left">
          Momo Smart is an online learning platform for Philippine junior and
          senior high schools: lessons, quizzes, games, grades and attendance in
          one place.
        </p>
        <nav
          aria-label="About Momo"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1"
        >
          <Link href="/learn" className="hover:text-ink font-semibold">
            Free lessons
          </Link>
          <Link href="/pricing" className="hover:text-ink font-semibold">
            Pricing
          </Link>
          <Link href="/about" className="hover:text-ink font-semibold">
            About
          </Link>
          <Link href="/privacy" className="hover:text-ink font-semibold">
            Privacy
          </Link>
          <Link href="/contact" className="hover:text-ink font-semibold">
            Contact
          </Link>
        </nav>
      </div>
    </footer>
  );
}
