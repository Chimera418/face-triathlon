import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

import { safeFileName } from "@/lib/domain/ids";
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES, uploadDir } from "@/lib/uploads";
import { handle, ok, fail, requireAdminApi, assertSameOrigin } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/uploads — stores one problem-statement file.
 *
 * Files are written outside the public directory and are only reachable through
 * `/api/files/[name]`, which serves them as inert attachments.
 */
export function POST(request: Request): Promise<Response> {
  return handle(async () => {
    await requireAdminApi();
    assertSameOrigin(request);

    const form = await request.formData();
    const file = form.get("file");

    if (!(file instanceof File)) return fail(400, "No file was uploaded.");
    if (file.size === 0) return fail(400, "The uploaded file is empty.");
    if (file.size > MAX_UPLOAD_BYTES) {
      return fail(413, `File is too large. The limit is ${MAX_UPLOAD_BYTES / 1024 / 1024} MB.`);
    }

    const cleanName = safeFileName(file.name);
    const extension = cleanName.includes(".") ? cleanName.split(".").pop()! : "";
    if (!ALLOWED_UPLOAD_TYPES.has(extension)) {
      return fail(
        415,
        `Unsupported file type ".${extension}". Allowed: ${[...ALLOWED_UPLOAD_TYPES.keys()].join(", ")}.`,
      );
    }

    // Random prefix prevents collisions and stops one upload overwriting another.
    const storedName = `${randomBytes(8).toString("hex")}-${cleanName}`;
    const directory = uploadDir();
    await mkdir(directory, { recursive: true });

    const target = path.resolve(directory, storedName);
    // Defence in depth: the resolved path must stay inside the upload directory.
    if (!target.startsWith(path.resolve(directory) + path.sep)) {
      return fail(400, "Invalid file name.");
    }

    await writeFile(target, Buffer.from(await file.arrayBuffer()));

    return ok({ fileUrl: `/api/files/${storedName}`, fileName: cleanName }, { status: 201 });
  });
}
