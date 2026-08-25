import { listPublicEvents } from "@/lib/data";
import { handle, ok } from "@/lib/api";

export const dynamic = "force-dynamic";

/** GET /api/events — public event list (drafts excluded). */
export function GET(): Promise<Response> {
  return handle(async () => ok(listPublicEvents()));
}
