import { readFile, stat } from "node:fs/promises";
import path from "node:path";

import {
  ALLOWED_UPLOAD_TYPES,
  STORED_NAME_PATTERN,
  STORED_NAME_PREFIX_LENGTH,
  uploadDir,
} from "@/lib/uploads";
import { handle, fail } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * GET /api/files/[name] — serves an uploaded problem statement.
 *
 * The name is pattern-checked and the resolved path is confined to the upload
 * directory, so `../` traversal cannot reach anything else on disk. Files are
 * always sent as attachments with `nosniff`, so nothing executes in the browser.
 */
export function GET(
  _request: Request,
  context: { params: Promise<{ name: string }> },
): Promise<Response> {
  return handle(async () => {
    const { name } = await context.params;

    if (!STORED_NAME_PATTERN.test(name)) return fail(400, "Invalid file name.");

    const directory = path.resolve(uploadDir());
    const target = path.resolve(directory, name);
    if (!target.startsWith(directory + path.sep)) return fail(400, "Invalid file name.");

    try {
      const info = await stat(target);
      if (!info.isFile()) return fail(404, "File not found.");
    } catch {
      return fail(404, "File not found.");
    }

    const extension = name.split(".").pop()?.toLowerCase() ?? "";
    const contentType = ALLOWED_UPLOAD_TYPES.get(extension) ?? "application/octet-stream";
    const downloadName = name.slice(STORED_NAME_PREFIX_LENGTH) || "problem-statement";

    const body = await readFile(target);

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
