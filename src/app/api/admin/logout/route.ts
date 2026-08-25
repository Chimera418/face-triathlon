import { logout } from "@/lib/auth";
import { handle, ok, assertSameOrigin } from "@/lib/api";

export const dynamic = "force-dynamic";

/** POST /api/admin/logout — clears the session cookie. */
export function POST(request: Request): Promise<Response> {
  return handle(async () => {
    assertSameOrigin(request);
    await logout();
    return ok({ ok: true });
  });
}
