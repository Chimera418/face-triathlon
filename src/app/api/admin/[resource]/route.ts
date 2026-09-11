import { run } from "@/lib/db";
import { getResource } from "@/lib/admin/resources";
import { revalidateContent, RESOURCE_TAGS } from "@/lib/cache";
import { handle, ok, fail, requireAdminApi, assertSameOrigin, ApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * Generic admin collection endpoint.
 *
 *   GET  /api/admin/[resource]   list every row (including unpublished)
 *   POST /api/admin/[resource]   create a row
 *
 * The resource name is only ever used to look up a definition in the registry —
 * it never reaches SQL, so table names cannot be injected through the URL.
 */

export function GET(
  _request: Request,
  context: { params: Promise<{ resource: string }> },
): Promise<Response> {
  return handle(async () => {
    await requireAdminApi();

    const { resource } = await context.params;
    const def = getResource(resource);
    if (!def) return fail(404, "Unknown resource.");

    return ok(await def.list());
  });
}

export function POST(
  request: Request,
  context: { params: Promise<{ resource: string }> },
): Promise<Response> {
  return handle(async () => {
    await requireAdminApi();
    assertSameOrigin(request);

    const { resource } = await context.params;
    const def = getResource(resource);
    if (!def) return fail(404, "Unknown resource.");

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ApiError(400, "Expected a JSON body.");
    }

    const parsed = def.schema.safeParse(body);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const path = issue.path.join(".") || "_";
        if (!(path in fields)) fields[path] = issue.message;
      }
      throw new ApiError(422, "Please fix the highlighted fields.", fields);
    }

    const columns = def.toColumns(parsed.data);
    for (const column of def.touch ?? []) columns[column] = new Date().toISOString();

    const names = Object.keys(columns);
    const sql =
      `INSERT INTO ${def.table} (${names.join(", ")}) ` +
      `VALUES (${names.map(() => "?").join(", ")}) RETURNING id`;

    const result = await run(sql, ...names.map((name) => columns[name]!));

    // Drop the public cache for this content type so the new row is live now
    // rather than when its TTL happens to expire.
    revalidateContent(...(RESOURCE_TAGS[resource] ?? []));

    return ok({ id: result.lastInsertRowid }, { status: 201 });
  });
}
