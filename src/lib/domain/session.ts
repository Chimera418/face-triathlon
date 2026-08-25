/**
 * Stateless admin sessions: a compact HMAC-SHA256 signed token stored in an
 * HttpOnly cookie. The payload is readable but not forgeable without the
 * server secret, and signatures are compared in constant time.
 * Pure module: only `node:crypto`, so it is directly testable under `node --test`.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

// Explicit extension: this module is also loaded directly by `node --test`,
// which resolves relative specifiers literally.
export { SESSION_COOKIE } from "./cookies.ts";

export interface SessionPayload {
  /** admin id */
  sub: number;
  email: string;
  role: "admin" | "superadmin";
  /** issued at (unix seconds) */
  iat: number;
  /** expires at (unix seconds) */
  exp: number;
}

export const DEFAULT_TTL_SECONDS = 60 * 60 * 8; // 8 hours

function b64url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromB64url(input: string): Buffer {
  return Buffer.from(input.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

function sign(data: string, secret: string): string {
  return b64url(createHmac("sha256", secret).update(data).digest());
}

export function createSessionToken(
  payload: Omit<SessionPayload, "iat" | "exp">,
  secret: string,
  ttlSeconds: number = DEFAULT_TTL_SECONDS,
  now: number = Math.floor(Date.now() / 1000),
): string {
  const full: SessionPayload = { ...payload, iat: now, exp: now + ttlSeconds };
  const body = b64url(JSON.stringify(full));
  return `${body}.${sign(body, secret)}`;
}

/**
 * Verifies signature and expiry. Returns null for anything suspicious —
 * callers treat null as "not authenticated" with no further branching.
 */
export function verifySessionToken(
  token: string | undefined | null,
  secret: string,
  now: number = Math.floor(Date.now() / 1000),
): SessionPayload | null {
  if (!token || !secret) return null;

  const dot = token.indexOf(".");
  if (dot <= 0 || dot === token.length - 1) return null;

  const body = token.slice(0, dot);
  const signature = token.slice(dot + 1);

  const expected = Buffer.from(sign(body, secret));
  const provided = Buffer.from(signature);
  if (expected.length !== provided.length) return null;
  if (!timingSafeEqual(expected, provided)) return null;

  let payload: SessionPayload;
  try {
    payload = JSON.parse(fromB64url(body).toString("utf8")) as SessionPayload;
  } catch {
    return null;
  }

  if (typeof payload?.sub !== "number" || typeof payload?.exp !== "number") return null;
  if (payload.exp <= now) return null;
  if (payload.role !== "admin" && payload.role !== "superadmin") return null;

  return payload;
}
