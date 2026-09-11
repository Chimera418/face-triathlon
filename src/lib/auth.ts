import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { get, run } from "./db";
import { verifyPassword, hashPassword, passwordStrengthError } from "./domain/password";
import {
  SESSION_COOKIE,
  DEFAULT_TTL_SECONDS,
  createSessionToken,
  verifySessionToken,
  type SessionPayload,
} from "./domain/session";

/**
 * Admin authentication.
 *
 * Sessions are HMAC-signed cookies (HttpOnly, SameSite=Lax, Secure in
 * production). Nothing about the admin identity is trusted from the client:
 * every protected page and route re-verifies the signature server-side.
 */

export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error(
      "SESSION_SECRET is missing or too short (needs 32+ characters). " +
        "Run `npm run db:seed` to generate .env.local, or set it in your environment.",
    );
  }
  return secret;
}

export interface AdminRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: "admin" | "superadmin";
  created_at: string;
}

/** Returns the verified session, or null. Never throws for anonymous visitors. */
export async function getAdminSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  let payload: SessionPayload | null;
  try {
    payload = verifySessionToken(token, getSessionSecret());
  } catch {
    return null; // Missing secret: fail closed.
  }
  if (!payload) return null;

  // The admin may have been deleted since the cookie was issued.
  const admin = await get<{ id: number }>("SELECT id FROM admins WHERE id = ?", payload.sub);
  return admin ? payload : null;
}

/** Page-level guard: redirects anonymous visitors to the login screen. */
export async function requireAdminPage(returnTo?: string): Promise<SessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    const next = returnTo ? `?next=${encodeURIComponent(returnTo)}` : "";
    redirect(`/admin/login${next}`);
  }
  return session;
}

/* --------------------------------------------------------- login attempts -- */

const attempts = new Map<string, { count: number; resetAt: number }>();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 10 * 60 * 1000;

function tooManyAttempts(key: string): boolean {
  const entry = attempts.get(key);
  if (!entry || Date.now() > entry.resetAt) return false;
  return entry.count >= MAX_ATTEMPTS;
}

function recordFailure(key: string): void {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now > entry.resetAt) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export type LoginResult =
  | { ok: true; session: SessionPayload }
  | { ok: false; error: string };

/**
 * Verifies credentials and sets the session cookie.
 * Failures are deliberately indistinguishable (unknown email vs wrong password).
 */
export async function login(email: string, password: string, clientKey: string): Promise<LoginResult> {
  if (tooManyAttempts(clientKey)) {
    return { ok: false, error: "Too many failed attempts. Try again in a few minutes." };
  }

  const admin = await get<AdminRow>("SELECT * FROM admins WHERE lower(email) = lower(?)", email);

  // Always run a verification so timing does not reveal whether the email exists.
  const stored = admin?.password_hash ?? "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAA";
  const valid = await verifyPassword(password, stored);

  if (!admin || !valid) {
    recordFailure(clientKey);
    return { ok: false, error: "Invalid email or password." };
  }

  attempts.delete(clientKey);

  const token = createSessionToken(
    { sub: admin.id, email: admin.email, role: admin.role },
    getSessionSecret(),
  );

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DEFAULT_TTL_SECONDS,
  });

  const session = verifySessionToken(token, getSessionSecret());
  return session ? { ok: true, session } : { ok: false, error: "Could not start a session." };
}

export async function logout(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** Creates an admin account. Used by the seed script and Admin → Settings. */
export async function createAdmin(
  name: string,
  email: string,
  password: string,
  role: "admin" | "superadmin" = "admin",
): Promise<{ ok: true; id: number } | { ok: false; error: string }> {
  const strengthError = passwordStrengthError(password);
  if (strengthError) return { ok: false, error: strengthError };

  const existing = await get<{ id: number }>(
    "SELECT id FROM admins WHERE lower(email) = lower(?)",
    email,
  );
  if (existing) return { ok: false, error: "An admin with that email already exists." };

  const hash = await hashPassword(password);
  const result = await run(
    "INSERT INTO admins (name, email, password_hash, role) VALUES (?, ?, ?, ?) RETURNING id",
    name,
    email.toLowerCase(),
    hash,
    role,
  );
  return { ok: true, id: result.lastInsertRowid };
}
