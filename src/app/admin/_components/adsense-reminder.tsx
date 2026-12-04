/**
 * Owner-only reminder on the Admin home: the steps to get Momo approved by
 * Google AdSense after the free lesson library went live (2026-12-04).
 * It is written here, not stored, so it needs no database change; it stops
 * showing after HIDE_AFTER (or remove it once AdSense approves Momo).
 */
const HIDE_AFTER = new Date("2027-03-01T00:00:00+08:00");

const STEPS: Array<{ from: string; title: string; text: string; href?: string }> = [
  {
    from: "2026-12-04",
    title: "Ask Google to read the key pages",
    text: "Search Console → top search bar → paste each address → Request indexing: /learn, the home page, /about, /learn/tle9-tel, /learn/tle9-cp.",
    href: "https://search.google.com/search-console",
  },
  {
    from: "2026-12-04",
    title: "Share the free lessons",
    text: "Send lesson links (www.momo-smart.com/learn) to students, the school page and other teachers. Real visitors help. Share them again when classes resume in January.",
    href: "/learn",
  },
  {
    from: "2026-12-04",
    title: "Add your personal touches",
    text: "Pick lessons you know well and send Claude a note for each, e.g. “Telecom, The Contact Center Industry: add that…”.",
  },
  {
    from: "2026-12-08",
    title: "Check how many pages are indexed",
    text: "Every few days: Search Console → Pages → watch the green Indexed number grow.",
    href: "https://search.google.com/search-console",
  },
  {
    from: "2027-01-18",
    title: "Request the AdSense review",
    text: "About 2 weeks after classes resume, once at least 100 pages are indexed and students have been visiting: AdSense → Sites → momo-smart.com → tick “I confirm I have fixed the issues” → Request review.",
    href: "https://adsense.google.com",
  },
];

const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00+08:00`).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    timeZone: "Asia/Manila",
  });

export function AdsenseReminder() {
  const now = new Date();
  if (now >= HIDE_AFTER) return null;
  return (
    <section className="shadow-card rounded-2xl border border-amber-300 bg-amber-50 p-5">
      <p className="text-[11px] font-bold tracking-wide text-amber-700 uppercase">
        Reminder · Google AdSense
      </p>
      <h2 className="text-ink mt-1 text-lg font-extrabold">
        Get Momo approved for ads
      </h2>
      <p className="text-muted mt-1 text-sm">
        The free lessons and sitemap are live and Search Console is verified.
        Next steps:
      </p>
      <ol className="mt-4 space-y-3">
        {STEPS.map((s, i) => {
          const due = now >= new Date(`${s.from}T00:00:00+08:00`);
          return (
            <li key={s.title} className="flex gap-3">
              <span
                className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  due ? "bg-amber-500 text-white" : "bg-line text-muted"
                }`}
              >
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="text-ink text-sm font-bold">
                  {s.href ? (
                    <a
                      href={s.href}
                      target={s.href.startsWith("http") ? "_blank" : undefined}
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      {s.title}
                    </a>
                  ) : (
                    s.title
                  )}
                  <span className="text-muted ml-2 text-xs font-semibold">
                    {due ? "now" : `from ${fmt(s.from)}`}
                  </span>
                </p>
                <p className="text-muted text-sm leading-relaxed">{s.text}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
