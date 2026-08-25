import { getPublicEvent, listProblemsForEvent } from "@/lib/data";
import { handle, ok, fail } from "@/lib/api";

export const dynamic = "force-dynamic";

/** GET /api/events/[slug] — one public event plus its released problems. */
export function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
): Promise<Response> {
  return handle(async () => {
    const { slug } = await context.params;
    const event = getPublicEvent(slug);
    if (!event) return fail(404, "Event not found.");

    return ok({ event, problems: listProblemsForEvent(event.id, true) });
  });
}
