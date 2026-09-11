import { run, transaction } from "@/lib/db";
import { getSettingsMap } from "@/lib/config";
import { settingsSchema } from "@/lib/domain/validation";
import { revalidateContent, TAG } from "@/lib/cache";
import { handle, ok, parseBody, requireAdminApi, assertSameOrigin } from "@/lib/api";
import { SETTING_KEYS } from "@/lib/config";

export const dynamic = "force-dynamic";

/** GET /api/admin/settings — current effective configuration. */
export function GET(): Promise<Response> {
  return handle(async () => {
    await requireAdminApi();
    return ok(await getSettingsMap());
  });
}

/** POST /api/admin/settings — bulk upsert of known configuration keys. */
export function POST(request: Request): Promise<Response> {
  return handle(async () => {
    await requireAdminApi();
    assertSameOrigin(request);

    const { entries } = await parseBody(request, settingsSchema);
    const allowed = new Set<string>(SETTING_KEYS);

    await transaction(async () => {
      for (const entry of entries) {
        // Unknown keys are ignored rather than stored, so the settings table
        // cannot be used as arbitrary attacker-controlled storage.
        if (!allowed.has(entry.key)) continue;
        await run(
          `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, now_iso())
           ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = now_iso()`,
          entry.key,
          entry.value,
        );
      }
    });

    // Settings gate registration windows and every branded string on the site.
    revalidateContent(TAG.settings, TAG.events);
    return ok({ ok: true });
  });
}
