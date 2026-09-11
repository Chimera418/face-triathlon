import {
  ALLOWED_UPLOAD_TYPES,
  STORED_NAME_PATTERN,
  STORED_NAME_PREFIX_LENGTH,
  downloadFromStorage,
} from "@/lib/uploads";
import { handle, fail } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * GET /api/files/[name] — serves an uploaded problem statement out of
 * Supabase Storage.
 *
 * The name is pattern-checked before it ever reaches Storage, so no request
 * can address an object outside the naming scheme this app itself generated.
 * Files are always sent as attachments with `nosniff`, so nothing executes in
 * the browser and the bucket's internal structure is never exposed directly.
 */
export function GET(
  _request: Request,
  context: { params: Promise<{ name: string }> },
): Promise<Response> {
  return handle(async () => {
    const { name } = await context.params;

    if (!STORED_NAME_PATTERN.test(name)) return fail(400, "Invalid file name.");

    const body = await downloadFromStorage(name);
    if (!body) return fail(404, "File not found.");

    const extension = name.split(".").pop()?.toLowerCase() ?? "";
    const contentType = ALLOWED_UPLOAD_TYPES.get(extension) ?? "application/octet-stream";
    const downloadName = name.slice(STORED_NAME_PREFIX_LENGTH) || "problem-statement";

    return new Response(new Uint8Array(body), {
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(body.byteLength),
        "Content-Disposition": `attachment; filename="${downloadName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=300",
      },
    });
  });
}
