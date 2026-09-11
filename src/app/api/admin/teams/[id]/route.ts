import { run } from "@/lib/db";
import { teamStatusSchema } from "@/lib/domain/validation";
import { revalidateContent, TAG } from "@/lib/cache";
import { handle, ok, fail, parseBody, requireAdminApi, assertSameOrigin, ApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

/** PATCH /api/admin/teams/[id] — change a team's status or organiser notes. */
export function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  return handle(async () => {
    await requireAdminApi();
    assertSameOrigin(request);

    const { id } = await context.params;
    const teamId = Number(id);
    if (!Number.isInteger(teamId) || teamId <= 0) throw new ApiError(400, "Invalid team id.");

    const input = await parseBody(request, teamStatusSchema);
    const result = await run(
      "UPDATE teams SET status = ?, notes = COALESCE(?, notes) WHERE id = ?",
      input.status,
      input.notes ?? null,
      teamId,
    );
    if (result.changes === 0) return fail(404, "Team not found.");

    // A disqualified or deleted team drops off the public standings.
    revalidateContent(TAG.leaderboard, TAG.shortlists, TAG.results);
    return ok({ ok: true });
  });
}

/** DELETE /api/admin/teams/[id] — removes the team, its members and scores. */
export function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  return handle(async () => {
    await requireAdminApi();
    assertSameOrigin(request);

    const { id } = await context.params;
    const teamId = Number(id);
    if (!Number.isInteger(teamId) || teamId <= 0) throw new ApiError(400, "Invalid team id.");

    const result = await run("DELETE FROM teams WHERE id = ?", teamId);
    if (result.changes === 0) return fail(404, "Team not found.");

    // A disqualified or deleted team drops off the public standings.
    revalidateContent(TAG.leaderboard, TAG.shortlists, TAG.results);
    return ok({ ok: true });
  });
}
