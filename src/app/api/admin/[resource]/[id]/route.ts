import { run } from "@/lib/db";
import { getResource } from "@/lib/admin/resources";
import { revalidateContent, RESOURCE_TAGS } from "@/lib/cache";
import { handle, ok, fail, requireAdminApi, assertSameOrigin, ApiError } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * Generic admin item endpoint.
 *
 *   PUT    /api/admin/[resource]/[id]   replace a row
 *   DELETE /api/admin/[resource]/[id]   remove a row
 */

async function resolve(context: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await context.params;
  const def = getResource(resource);
  const numericId = Number(id);

  if (!def) throw new ApiError(404, "Unknown resource.");
  if (!Number.isInteger(numericId) || numericId <= 0) throw new ApiError(400, "Invalid id.");

  return { def, id: numericId, resource };
}

export function PUT(
  request: Request,
  context: { params: Promise<{ resource: string; id: string }> },
): Promise<Response> {
  return handle(async () => {
    await requireAdminApi();
    assertSameOrigin(request);

    const { def, id, resource } = await resolve(context);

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
    const sql = `UPDATE ${def.table} SET ${names.map((n) => `${n} = ?`).join(", ")} WHERE id = ?`;

    const result = await run(sql, ...names.map((name) => columns[name]!), id);
    if (result.changes === 0) return fail(404, "Record not found.");

    revalidateContent(...(RESOURCE_TAGS[resource] ?? []));
    return ok({ ok: true });
  });
}

export function DELETE(
  request: Request,
  context: { params: Promise<{ resource: string; id: string }> },
): Promise<Response> {
  return handle(async () => {
    await requireAdminApi();
    assertSameOrigin(request);

    const { def, id, resource } = await resolve(context);

    const result = await run(`DELETE FROM ${def.table} WHERE id = ?`, id);
    if (result.changes === 0) return fail(404, "Record not found.");

    revalidateContent(...(RESOURCE_TAGS[resource] ?? []));
    return ok({ ok: true });
  });
}
