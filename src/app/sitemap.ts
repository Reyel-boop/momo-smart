import { type MetadataRoute } from "next";

import { LEARN_SUBJECTS } from "~/server/learn";

const SITE = "https://www.momo-smart.com";

/** Public pages only: the home page, About, Privacy and every free lesson. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE}/learn`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE}/pricing`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/about`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE}/contact`, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE}/privacy`, changeFrequency: "yearly", priority: 0.3 },
  ];
  for (const s of LEARN_SUBJECTS) {
    pages.push({ url: `${SITE}/learn/${s.slug}`, changeFrequency: "monthly", priority: 0.8 });
    for (const u of s.units)
      for (const l of u.lessons)
        pages.push({ url: `${SITE}/learn/${s.slug}/${l.slug}`, changeFrequency: "monthly", priority: 0.7 });
  }
  return pages;
}
