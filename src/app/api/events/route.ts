import { listPublicEvents } from "@/lib/data";
import { handle, ok } from "@/lib/api";

export const dynamic = "force-dynamic";

/** GET /api/events — public event list (drafts excluded). */
export function GET(): Promise<Response> {
  return handle(async () =>
    ok(await listPublicEvents(), {
      // Public, identical for everyone, and changes only when an admin edits.
      headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" },
    }),
  );
}
