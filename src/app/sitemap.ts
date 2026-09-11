import type { MetadataRoute } from "next";

import { listPublicEvents } from "@/lib/data";

export const dynamic = "force-dynamic";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const STATIC_ROUTES: Array<{ path: string; priority: number; frequency: "daily" | "weekly" }> = [
  { path: "", priority: 1, frequency: "daily" },
  { path: "/events", priority: 0.9, frequency: "weekly" },
  { path: "/problems", priority: 0.8, frequency: "daily" },
  { path: "/leaderboard", priority: 0.9, frequency: "daily" },
  { path: "/register", priority: 0.9, frequency: "weekly" },
  { path: "/timeline", priority: 0.7, frequency: "weekly" },
  { path: "/rules", priority: 0.7, frequency: "weekly" },
  { path: "/announcements", priority: 0.8, frequency: "daily" },
  { path: "/prizes", priority: 0.6, frequency: "weekly" },
  { path: "/results", priority: 0.7, frequency: "daily" },
  { path: "/faq", priority: 0.6, frequency: "weekly" },
  { path: "/contact", priority: 0.5, frequency: "weekly" },
];

/** Includes every published event page, so new parts are indexed automatically. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticEntries = STATIC_ROUTES.map((route) => ({
    url: `${siteUrl}${route.path}`,
    lastModified: now,
    changeFrequency: route.frequency,
    priority: route.priority,
  }));

  const events = await listPublicEvents();
  const eventEntries = events.map((event) => ({
    url: `${siteUrl}/events/${event.slug}`,
    lastModified: new Date(event.updated_at),
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  return [...staticEntries, ...eventEntries];
}
