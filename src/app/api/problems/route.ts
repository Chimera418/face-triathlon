import { listPublicProblems } from "@/lib/data";
import { handle, ok } from "@/lib/api";

export const dynamic = "force-dynamic";

/** GET /api/problems — released problem statements, optionally filtered. */
export function GET(request: Request): Promise<Response> {
  return handle(async () => {
    const params = new URL(request.url).searchParams;
    return ok(
      await listPublicProblems({
        event: params.get("event") ?? undefined,
        category: params.get("category") ?? undefined,
        difficulty: params.get("difficulty") ?? undefined,
        status: params.get("status") ?? undefined,
      }),
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } },
    );
  });
}
