import type { MetadataRoute } from "next";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Admin tooling, private confirmation slips and API routes stay out of search.
        disallow: ["/admin", "/admin/", "/api/", "/register/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
