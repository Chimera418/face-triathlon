import { login } from "@/lib/auth";
import { loginSchema } from "@/lib/domain/validation";
import { handle, ok, fail, parseBody, assertSameOrigin, clientKey } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/login
 *
 * On success sets an HttpOnly, SameSite=Lax session cookie. Failures are
 * generic on purpose — the response never reveals whether the email exists.
 */
export function POST(request: Request): Promise<Response> {
  return handle(async () => {
    assertSameOrigin(request);

    const { email, password } = await parseBody(request, loginSchema);
    const result = await login(email, password, clientKey(request));

    if (!result.ok) return fail(401, result.error);
    return ok({ ok: true, name: result.session.email });
  });
}
