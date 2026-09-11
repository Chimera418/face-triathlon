import "server-only";

import postgres from "postgres";
import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Postgres access via `postgres` (porsager) — no ORM, every query below is a
 * plain parameterised statement. Designed for Supabase: point `DATABASE_URL`
 * at the "Transaction" connection pooler (port 6543) for serverless hosts, or
 * the direct/session connection for a long-running Node process.
 *
 * Booleans are still INTEGER 0|1 and timestamps are still TEXT — see
 * db/schema.sql for why. That is what let this migration touch only this file
 * plus the async plumbing, not every comparison in the app.
 */

function connectionString(): string {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and paste your " +
        "Supabase connection string (Project Settings → Database → Connection string, " +
        "\"Transaction\" pooler mode for serverless hosting).",
    );
  }
  return url;
}

// Next.js reloads modules on every edit in dev; cache the pool on globalThis so
// hot reload does not open a new connection pool on every save.
const globalForDb = globalThis as unknown as { __trialathonSql?: postgres.Sql };

function connect(): postgres.Sql {
  return postgres(connectionString(), {
    // Supabase's pooler is PgBouncer in transaction mode, which does not
    // support prepared statements across requests.
    prepare: false,
    // A page that loads several independent things does so with Promise.all;
    // if the pool is smaller than that fan-out, those queries serialise into
    // waves and the page pays the round trip several times over. 10 covers the
    // widest fan-out here (the homepage) in a single wave, while staying small
    // enough that many concurrent serverless instances don't exhaust the
    // pooler — which is multiplexing them down to far fewer real backends.
    max: 10,
    // Release idle connections quickly so a scaled-out deployment doesn't sit
    // on connections it isn't using.
    idle_timeout: 20,
    connect_timeout: 10,
  });
}

function pool(): postgres.Sql {
  globalForDb.__trialathonSql ??= connect();
  return globalForDb.__trialathonSql;
}

/**
 * Holds the active transaction's `sql` tag while `transaction()` is running,
 * so `all/get/run` below can join it without every call site having to thread
 * a connection object through — the call sites read exactly as they did against
 * SQLite, they just gained `await`.
 */
const txContext = new AsyncLocalStorage<postgres.TransactionSql>();

function active(): postgres.Sql | postgres.TransactionSql {
  return txContext.getStore() ?? pool();
}

/** Bound values accepted by `postgres` tagged-template queries. */
export type SqlValue = string | number | bigint | null | boolean | Uint8Array;

/**
 * `postgres` uses tagged templates, not `?` placeholders. `all/get/run` accept
 * plain `?`-style SQL strings (unchanged from the SQLite version) and splice
 * the params in as `sql.unsafe(text, params)` — still fully parameterised on
 * the wire, just via positional `$1, $2, ...` under the hood rather than a tag.
 */
function toPositional(query: string): string {
  let index = 0;
  return query.replace(/\?/g, () => `$${++index}`);
}

export async function all<T>(query: string, ...params: SqlValue[]): Promise<T[]> {
  const rows = await active().unsafe(toPositional(query), params as never[]);
  return rows as unknown as T[];
}

export async function get<T>(query: string, ...params: SqlValue[]): Promise<T | null> {
  const rows = await all<T>(query, ...params);
  return rows[0] ?? null;
}

export interface RunResult {
  changes: number;
  lastInsertRowid: number;
}

/**
 * For UPDATE/DELETE, `changes` comes from the driver's row count.
 * For INSERT, callers that need the new id must include `RETURNING id` in
 * `query` themselves — `run()` reads it off the first returned row when present.
 */
export async function run(query: string, ...params: SqlValue[]): Promise<RunResult> {
  const rows = await active().unsafe(toPositional(query), params as never[]);
  const first = (rows as unknown as Array<{ id?: number }>)[0];
  return {
    changes: rows.count,
    lastInsertRowid: typeof first?.id === "number" ? first.id : 0,
  };
}

/**
 * Runs `fn` inside a real Postgres transaction (`sql.begin`), rolling back if
 * it throws. Used for multi-table writes such as registration (team +
 * participants + score must be atomic).
 *
 * `fn` itself stays synchronous-looking — it calls the same `all/get/run`
 * helpers, which pick up the active transaction via AsyncLocalStorage.
 */
export async function transaction<T>(fn: () => Promise<T>): Promise<T> {
  // `postgres`'s `.begin()` return type is `UnwrapPromiseArray<T>`, which it
  // cannot unify with our own `T` — the runtime behaviour (resolve to fn's
  // return value, or reject and roll back if fn throws) is exactly right.
  const result = await pool().begin((tx) => txContext.run(tx, fn));
  return result as T;
}

/** True when an error is a Postgres uniqueness violation (SQLSTATE 23505). */
export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505"
  );
}

/** Booleans are stored as INTEGER 0|1. */
export const bool = (value: unknown): boolean => value === 1 || value === true;
export const toInt = (value: boolean | number): number => (value ? 1 : 0);
