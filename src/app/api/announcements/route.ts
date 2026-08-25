import { listPublicAnnouncements } from "@/lib/data";
import { handle, ok } from "@/lib/api";

export const dynamic = "force-dynamic";

/** GET /api/announcements — published announcements only. */
export function GET(request: Request): Promise<Response> {
  return handle(async () => {
    const limit = Number(new URL(request.url).searchParams.get("limit"));
    return ok(listPublicAnnouncements(Number.isFinite(limit) && limit > 0 ? limit : undefined));
  });
}
