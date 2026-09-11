import { requireAdminApi, handle, ok, fail, parseBody, assertSameOrigin, clientKey, rateLimit, sweepRateLimits } from "@/lib/api";
import { registrationSchema } from "@/lib/domain/validation";
import { createRegistration, listTeams, RegistrationError } from "@/lib/data";
import { revalidateContent, TAG } from "@/lib/cache";

export const dynamic = "force-dynamic";

/**
 * POST /api/registrations — public team registration.
 *
 * Rate limited per IP, origin-checked, and fully re-validated server-side
 * against live event configuration before anything is written.
 */
export function POST(request: Request): Promise<Response> {
  return handle(async () => {
    assertSameOrigin(request);
    sweepRateLimits();
    // Generous per-IP ceiling: a whole campus can share one NAT address, so this
    // is sized to stop scripted abuse without blocking a genuine registration rush.
    rateLimit(`register:${clientKey(request)}`, 20, 10 * 60 * 1000);

    const input = await parseBody(request, registrationSchema);

    try {
      const result = await createRegistration(input);

      // The new team enters the standings with a zero score row.
      revalidateContent(TAG.leaderboard);
      return ok(result, { status: 201 });
    } catch (error) {
      if (error instanceof RegistrationError) {
        return fail(422, error.message, error.field ? { [error.field]: error.message } : undefined);
      }
      throw error;
    }
  });
}

/** GET /api/registrations — admin only; participant data is never public. */
export function GET(request: Request): Promise<Response> {
  return handle(async () => {
    await requireAdminApi();

    const params = new URL(request.url).searchParams;
    return ok(
      await listTeams({
        event: params.get("event") ?? undefined,
        status: params.get("status") ?? undefined,
        q: params.get("q") ?? undefined,
      }),
    );
  });
}
