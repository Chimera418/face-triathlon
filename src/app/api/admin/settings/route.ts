import { run, transaction } from "@/lib/db";
import { getSettingsMap } from "@/lib/config";
import { settingsSchema } from "@/lib/domain/validation";
import { handle, ok, parseBody, requireAdminApi, assertSameOrigin } from "@/lib/api";
import { SETTING_KEYS } from "@/lib/config";

export const dynamic = "force-dynamic";

/** GET /api/admin/settings — current effective configuration. */
export function GET(): Promise<Response> {
  return handle(async () => {
    await requireAdminApi();
    return ok(getSettingsMap());
  });
}

/** POST /api/admin/settings — bulk upsert of known configuration keys. */
export function POST(request: Request): Promise<Response> {
  return handle(async () => {
    await requireAdminApi();
    assertSameOrigin(request);

    const { entries } = await parseBody(request, settingsSchema);
    const allowed = new Set<string>(SETTING_KEYS);

    transaction(() => {
      for (const entry of entries) {
        // Unknown keys are ignored rather than stored, so the settings table
        // cannot be used as arbitrary attacker-controlled storage.
        if (!allowed.has(entry.key)) continue;
        run(
          `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
           ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
          entry.key,
          entry.value,
        );
      }
    });

    return ok({ ok: true });
  });
}
