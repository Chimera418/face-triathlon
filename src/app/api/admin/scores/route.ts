import { upsertScore, listScores } from "@/lib/data";
import { scoreSchema } from "@/lib/domain/validation";
import { revalidateContent, TAG } from "@/lib/cache";
import { handle, ok, parseBody, requireAdminApi, assertSameOrigin } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/scores — create or update one team's score for one event.
 *
 * This is the only path that can change a leaderboard position, and it is
 * admin-only: participants cannot alter their own standing from the browser.
 */
export function POST(request: Request): Promise<Response> {
  return handle(async () => {
    await requireAdminApi();
    assertSameOrigin(request);

    const input = await parseBody(request, scoreSchema);
    await upsertScore(input);

    revalidateContent(TAG.leaderboard);
    return ok({ ok: true });
  });
}

/** GET /api/admin/scores?event=slug — every team with its current score. */
export function GET(request: Request): Promise<Response> {
  return handle(async () => {
    await requireAdminApi();
    const event = new URL(request.url).searchParams.get("event") ?? undefined;
    return ok(await listScores(event));
  });
}
