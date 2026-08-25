import { getLeaderboard, listLeaderboardScopes } from "@/lib/data";
import { handle, ok, fail } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * GET /api/leaderboard?scope=overall|<event-slug>
 *
 * Polled by the public leaderboard every 10 seconds. Ranks are recomputed from
 * score rows on each request, so an admin score edit shows up immediately.
 */
export function GET(request: Request): Promise<Response> {
  return handle(async () => {
    const scope = new URL(request.url).searchParams.get("scope") ?? "overall";

    if (scope !== "overall") {
      const allowed = listLeaderboardScopes().some((item) => item.slug === scope);
      if (!allowed) return fail(404, "No public leaderboard for that event.");
    }

    return ok(getLeaderboard(scope), {
      headers: { "Cache-Control": "no-store" },
    });
  });
}
