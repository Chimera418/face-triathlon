import "server-only";

import { unstable_cache, revalidateTag } from "next/cache";

/**
 * Read-through cache for public data.
 *
 * Every public page previously issued ~10 separate round trips to Postgres per
 * request, and nothing was reused between requests — so page latency was
 * (queries × network round trip), and load scaled linearly with visitors. That
 * is fine against a local file and expensive against a hosted database.
 *
 * Public content is read constantly and written rarely, so it is cached here
 * with two independent freshness guarantees:
 *
 *   1. `revalidateContent()` on every admin write busts the relevant tags, so
 *      an edit shows up immediately.
 *   2. A short TTL expires entries anyway. This is the backstop that matters
 *      in production: on a multi-instance host, a tag busted on the instance
 *      that handled the write does not propagate to the others, so the TTL is
 *      what bounds staleness everywhere else.
 *
 * Admin reads are deliberately NOT cached — organisers must always see their
 * own writes, and that traffic is tiny.
 */

export const TAG = {
  settings: "settings",
  events: "events",
  problems: "problems",
  announcements: "announcements",
  leaderboard: "leaderboard",
  shortlists: "shortlists",
  results: "results",
  prizes: "prizes",
  faqs: "faqs",
  rules: "rules",
  timeline: "timeline",
} as const;

export type Tag = (typeof TAG)[keyof typeof TAG];

/**
 * Seconds. Tuned to how often each thing actually changes during an event, and
 * how noticeable staleness would be.
 */
export const TTL = {
  /** Standings move constantly while a round is live and the board polls every 10s. */
  leaderboard: 5,
  /** Announcements, problems, shortlists, results — published during the event. */
  content: 30,
  /** Event config, site settings, the timeline — edited before it, not during. */
  config: 60,
  /** Rules, FAQ, prizes — effectively static once written. */
  static: 300,
} as const;

/**
 * Wraps a read in the Next.js data cache. Arguments are part of the cache key,
 * so `getLeaderboard("overall")` and `getLeaderboard("part-1")` cache separately.
 */
export function cachedRead<A extends unknown[], R>(
  fn: (...args: A) => Promise<R>,
  keyParts: string[],
  options: { tags: Tag[]; revalidate: number },
): (...args: A) => Promise<R> {
  // unstable_cache is typed against `(...args: any[]) => Promise<any>`; this
  // wrapper is the one place that widening happens, so call sites keep their
  // real argument and return types.
  return unstable_cache(fn as (...args: unknown[]) => Promise<R>, keyParts, {
    tags: options.tags,
    revalidate: options.revalidate,
  }) as (...args: A) => Promise<R>;
}

/**
 * Call after any admin write so the public site reflects it immediately rather
 * than waiting out the TTL. Safe to call with several tags at once.
 */
export function revalidateContent(...tags: Tag[]): void {
  for (const tag of tags) {
    // `expire: 0` = drop the entry now rather than serving it while refreshing.
    revalidateTag(tag, { expire: 0 });
  }
}

/** Which tags a given admin resource invalidates when it changes. */
export const RESOURCE_TAGS: Record<string, Tag[]> = {
  // Event config gates problem/leaderboard/result visibility, so an event edit
  // can change what every one of those queries returns.
  events: [TAG.events, TAG.problems, TAG.leaderboard, TAG.results, TAG.timeline],
  problems: [TAG.problems],
  announcements: [TAG.announcements],
  shortlists: [TAG.shortlists],
  results: [TAG.results],
  prizes: [TAG.prizes],
  faqs: [TAG.faqs],
  rules: [TAG.rules],
  timeline: [TAG.timeline],
};
