import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

// /robots.txt — let crawlers index the public reading pages, keep them out
// of account/admin areas and the API (nothing useful to index there, and
// most of it just redirects to sign-in), and point them at the sitemap.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin",
        "/manage",
        "/profile",
        "/favorites",
        "/history",
        "/login",
        "/signup",
        "/forgot-password",
        "/reset-password",
        // The MangaDex zone: content fetched live from MangaDex, not
        // ours to have indexed (its pages also send noindex).
        "/browse",
        "/read",
        // looks up a MangaDex title's first chapter; /capsule itself is fine
        "/capsule/",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
