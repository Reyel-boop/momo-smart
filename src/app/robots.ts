import { type MetadataRoute } from "next";

/** Search engines read the public pages; the signed-in app stays out of search. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/", "/student/", "/teacher/", "/admin/", "/account/", "/sso"],
      },
    ],
    sitemap: "https://www.momo-smart.com/sitemap.xml",
  };
}
