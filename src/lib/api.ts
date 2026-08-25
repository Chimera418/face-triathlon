import "server-only";

import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";

import { getAdminSession } from "./auth";
import { fieldErrors } from "./domain/validation";
import type { SessionPayload } from "./domain/session";

/** Helpers shared by every route handler: responses, auth, CSRF, rate limiting. */

export function ok<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json(data as object, init);
}

export function fail(status: number, error: string, fields?: Record<string, string>): NextResponse {
  return NextResponse.json({ error, ...(fields ? { fields } : {}) }, { status });
}

/** Raised by guards; `handle` turns it into the right HTTP response. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

/**
 * Wraps a handler so validation failures and guard errors become clean JSON
 * instead of a stack trace, and unexpected errors never leak internals.
 */
export function handle(fn: () => Promise<Response>): Promise<Response> {
  return fn().catch((error: unknown) => {
    if (error instanceof ApiError) return fail(error.status, error.message, error.fields);
    if (error instanceof ZodError) return fail(422, "Validation failed", fieldErrors(error));
    if (error instanceof Error && /UNIQUE constraint failed/i.test(error.message)) {
      return fail(409, "That record already exists.");
    }
    console.error("[api]", error);
    return fail(500, "Something went wrong. Please try again.");
  });
}

/** Admin guard for route handlers. Throws 401 for anonymous callers. */
export async function requireAdminApi(): Promise<SessionPayload> {
  const session = await getAdminSession();
  if (!session) throw new ApiError(401, "Authentication required.");
  return session;
}

/**
 * CSRF defence for cookie-authenticated mutations: the request Origin must
 * match the host serving it. Same-origin fetches from our own pages always do.
 */
export function assertSameOrigin(request: Request): void {
  if (request.method === "GET" || request.method === "HEAD") return;

  const origin = request.headers.get("origin");
  if (!origin) return; // Non-browser client; cookies are not attached cross-site anyway.

  const host = request.headers.get("host");
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new ApiError(403, "Invalid request origin.");
  }
  if (!host || originHost !== host) throw new ApiError(403, "Cross-origin request blocked.");
}

/** Parses and validates a JSON body, throwing a 422 with field errors on failure. */
export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiError(400, "Expected a JSON body.");
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new ApiError(422, "Please fix the highlighted fields.", fieldErrors(result.error));
  }
  return result.data;
}

/* ----------------------------------------------------------- rate limiting -- */

const buckets = new Map<string, { count: number; resetAt: number }>();

/** Best-effort client key. Trusts proxy headers only for coarse rate limiting. */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  return ip;
}

/**
 * Fixed-window limiter. In-memory by design: this deployment is a single Node
 * process, so an external store would be extra infrastructure for no gain.
 */
export function rateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    throw new ApiError(429, "Too many requests. Please slow down and try again shortly.");
  }
}

/** Occasionally drop expired buckets so the map cannot grow without bound. */
export function sweepRateLimits(): void {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (now > bucket.resetAt) buckets.delete(key);
  }
}
