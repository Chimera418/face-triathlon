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
      const scopes = await listLeaderboardScopes();
      const allowed = scopes.some((item) => item.slug === scope);
      if (!allowed) return fail(404, "No public leaderboard for that event.");
    }

    return ok(await getLeaderboard(scope), {
      headers: {
        // Standings are public and identical for every viewer, and the board
        // polls this every 10s per open tab. Letting the CDN answer most of
        // those keeps the database flat as viewers scale: 300 tabs is ~30 rps
        // at the edge but only a couple of requests a minute reaching here.
        // `stale-while-revalidate` means a refresh never blocks a reader.
        "Cache-Control": "public, s-maxage=5, stale-while-revalidate=30",
      },
    });
  });
}
