import "server-only";

import path from "node:path";

/**
 * Shared upload configuration for the write route (`/api/admin/uploads`) and
 * the read route (`/api/files/[name]`). Keeping the allow-list and the storage
 * location in one place means the two routes cannot drift apart.
 */

/** Extension allow-list. Nothing executable or script-like is accepted. */
export const ALLOWED_UPLOAD_TYPES = new Map<string, string>([
  ["pdf", "application/pdf"],
  ["zip", "application/zip"],
  ["txt", "text/plain; charset=utf-8"],
  ["md", "text/markdown; charset=utf-8"],
  ["csv", "text/csv; charset=utf-8"],
  ["png", "image/png"],
  ["jpg", "image/jpeg"],
  ["jpeg", "image/jpeg"],
]);

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

/** Stored names are `<16 hex>-<safe name>`; nothing else is ever served. */
export const STORED_NAME_PATTERN = /^[0-9a-f]{16}-[A-Za-z0-9._-]{1,96}$/;

/** Length of the `<16 hex>-` prefix, stripped to recover the display name. */
export const STORED_NAME_PREFIX_LENGTH = 17;

/**
 * Absolute path to the upload directory.
 *
 * UPLOAD_DIR is configurable, so the bundler cannot resolve this statically;
 * the ignore comment stops it tracing the entire project into the server output.
 */
export function uploadDir(): string {
  const configured = process.env.UPLOAD_DIR ?? path.join("data", "uploads");
  return path.isAbsolute(configured)
    ? configured
    : path.join(/* turbopackIgnore: true */ process.cwd(), configured);
}
