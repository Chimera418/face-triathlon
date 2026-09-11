import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Shared upload configuration and Supabase Storage client for the write route
 * (`/api/admin/uploads`) and the read route (`/api/files/[name]`). Keeping the
 * allow-list and the storage access in one place means the two routes cannot
 * drift apart.
 *
 * Files live in Supabase Storage, not on local disk — a serverless host's
 * filesystem is ephemeral and read-only, so anything written to `data/uploads`
 * would vanish (or fail to write at all) between requests.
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

/** Stored object names are `<16 hex>-<safe name>`; nothing else is ever served. */
export const STORED_NAME_PATTERN = /^[0-9a-f]{16}-[A-Za-z0-9._-]{1,96}$/;

/** Length of the `<16 hex>-` prefix, stripped to recover the display name. */
export const STORED_NAME_PREFIX_LENGTH = 17;

let client: SupabaseClient | null = null;

/**
 * Server-side Supabase client using the service role key, which bypasses
 * Storage RLS policies. This is safe only because every call site is already
 * behind `requireAdminApi()` (uploads) or serves a public, non-sensitive
 * problem-statement file (downloads) — the key itself never reaches the
 * browser bundle.
 */
function storageClient(): SupabaseClient {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not set. Copy .env.example to .env.local " +
        "and fill in your Supabase project's Project Settings → API values.",
    );
  }

  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

function bucketName(): string {
  return process.env.SUPABASE_STORAGE_BUCKET ?? "problem-statements";
}

/** Uploads one file to the problem-statements bucket under `storedName`. */
export async function uploadToStorage(
  storedName: string,
  body: Buffer,
  contentType: string,
): Promise<void> {
  const { error } = await storageClient()
    .storage.from(bucketName())
    .upload(storedName, body, { contentType, upsert: false });
  if (error) throw error;
}

/** Downloads one file by its stored name, or null if it does not exist. */
export async function downloadFromStorage(storedName: string): Promise<Buffer | null> {
  const { data, error } = await storageClient().storage.from(bucketName()).download(storedName);
  if (error || !data) return null;
  return Buffer.from(await data.arrayBuffer());
}
