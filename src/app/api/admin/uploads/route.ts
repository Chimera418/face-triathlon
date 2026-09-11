import { randomBytes } from "node:crypto";

import { safeFileName } from "@/lib/domain/ids";
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES, uploadToStorage } from "@/lib/uploads";
import { handle, ok, fail, requireAdminApi, assertSameOrigin } from "@/lib/api";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/uploads — stores one problem-statement file in Supabase
 * Storage and is only reachable through `/api/files/[name]`, which serves it
 * back as an inert attachment.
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
    const contentType = ALLOWED_UPLOAD_TYPES.get(extension);
    if (!contentType) {
      return fail(
        415,
        `Unsupported file type ".${extension}". Allowed: ${[...ALLOWED_UPLOAD_TYPES.keys()].join(", ")}.`,
      );
    }

    // Random prefix prevents collisions and stops one upload overwriting another.
    const storedName = `${randomBytes(8).toString("hex")}-${cleanName}`;
    const body = Buffer.from(await file.arrayBuffer());

    await uploadToStorage(storedName, body, contentType);

    return ok({ fileUrl: `/api/files/${storedName}`, fileName: cleanName }, { status: 201 });
  });
}
