/**
 * Public identifier generation (registration IDs, team codes, safe file names).
 * Pure module: only `node:crypto`, so it is directly testable under `node --test`.
 */

import { randomBytes } from "node:crypto";

// Crockford-style alphabet: no 0/O/1/I/L/U, so codes survive being read aloud
// or copied off a screen at a help desk.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

/** Uniform random code using rejection sampling (no modulo bias). */
export function randomCode(length = 6): string {
  const limit = 256 - (256 % ALPHABET.length);
  let out = "";
  while (out.length < length) {
    for (const byte of randomBytes(length * 2)) {
      if (byte >= limit) continue;
      out += ALPHABET[byte % ALPHABET.length];
      if (out.length === length) break;
    }
  }
  return out;
}

/** e.g. `TRL-26-H7X4Q2` — printed on the confirmation slip. */
export function generateRegistrationId(year: number = new Date().getFullYear()): string {
  return `TRL-${String(year).slice(-2)}-${randomCode(6)}`;
}

export function isValidRegistrationId(value: string): boolean {
  return /^TRL-\d{2}-[23456789ABCDEFGHJKMNPQRSTVWXYZ]{6}$/.test(value);
}

/** e.g. `TM-P1-0007` — stable and human-sortable per event part. */
export function generateTeamCode(partNumber: number, sequence: number): string {
  return `TM-P${partNumber}-${String(sequence).padStart(4, "0")}`;
}

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/**
 * Strips directory traversal and unsafe characters from an uploaded file name,
 * preserving a single extension. Never returns an empty string.
 */
export function safeFileName(input: string): string {
  const base = input.split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  const stem = dot > 0 ? base.slice(0, dot) : base;
  const ext = dot > 0 ? base.slice(dot + 1) : "";

  const cleanStem = stem
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^[.-]+/, "")
    .slice(0, 80);
  const cleanExt = ext.replace(/[^a-zA-Z0-9]+/g, "").slice(0, 10).toLowerCase();

  const safeStem = cleanStem.length > 0 ? cleanStem : "file";
  return cleanExt ? `${safeStem}.${cleanExt}` : safeStem;
}
