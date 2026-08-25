import "server-only";

import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";

/**
 * SQLite access via Node's built-in `node:sqlite` driver — no native build step
 * and no ORM. Every query below is parameterised; values are never concatenated
 * into SQL, which is what keeps injection off the table.
 *
 * The schema is applied on first connect. Every statement in `db/schema.sql` is
 * `CREATE ... IF NOT EXISTS`, so booting an existing database is a no-op.
 */

const DB_FILE = process.env.DATABASE_PATH ?? path.join("data", "trialathon.db");

// Next.js reloads modules on every edit in dev; cache the handle on globalThis
// so we do not leak a file handle per hot reload.
const globalForDb = globalThis as unknown as { __trialathonDb?: DatabaseSync };

function connect(): DatabaseSync {
  // The path is configurable via DATABASE_PATH, so the bundler cannot statically
  // resolve it. Opt out of tracing rather than pulling the whole project in.
  const absolute = path.isAbsolute(DB_FILE)
    ? DB_FILE
    : path.join(/* turbopackIgnore: true */ process.cwd(), DB_FILE);
  mkdirSync(path.dirname(absolute), { recursive: true });

  const connection = new DatabaseSync(absolute);
  // WAL keeps reads (public site) from blocking writes (admin dashboard).
  connection.exec("PRAGMA journal_mode = WAL");
  connection.exec("PRAGMA foreign_keys = ON");
  connection.exec("PRAGMA busy_timeout = 5000");

  const schema = readFileSync(path.join(process.cwd(), "db", "schema.sql"), "utf8");
  connection.exec(schema);

  return connection;
}

export function db(): DatabaseSync {
  if (!globalForDb.__trialathonDb) {
    globalForDb.__trialathonDb = connect();
  }
  return globalForDb.__trialathonDb;
}

/** SQLite accepts numbers, strings, null, bigint and buffers as bound values. */
export type SqlValue = string | number | bigint | null | Uint8Array;

/** node:sqlite returns null-prototype rows; normalise them to plain objects. */
function plain<T>(row: unknown): T {
  return { ...(row as object) } as T;
}

export function all<T>(sql: string, ...params: SqlValue[]): T[] {
  return db()
    .prepare(sql)
    .all(...params)
    .map((row) => plain<T>(row));
}

export function get<T>(sql: string, ...params: SqlValue[]): T | null {
  const row = db()
    .prepare(sql)
    .get(...params);
  return row === undefined ? null : plain<T>(row);
}

export interface RunResult {
  changes: number;
  lastInsertRowid: number;
}

export function run(sql: string, ...params: SqlValue[]): RunResult {
  const result = db()
    .prepare(sql)
    .run(...params);
  return {
    changes: Number(result.changes),
    lastInsertRowid: Number(result.lastInsertRowid),
  };
}

/**
 * Runs `fn` inside a transaction, rolling back if it throws. Used for
 * multi-table writes such as registration (team + participants must be atomic).
 */
export function transaction<T>(fn: () => T): T {
  const connection = db();
  connection.exec("BEGIN IMMEDIATE");
  try {
    const result = fn();
    connection.exec("COMMIT");
    return result;
  } catch (error) {
    try {
      connection.exec("ROLLBACK");
    } catch {
      // The transaction was already rolled back by SQLite; surface the original error.
    }
    throw error;
  }
}

/** True when an error is a SQLite uniqueness violation. */
export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Error && /UNIQUE constraint failed/i.test(error.message);
}

/** Booleans are stored as INTEGER 0|1. */
export const bool = (value: unknown): boolean => value === 1 || value === true;
export const toInt = (value: boolean | number): number => (value ? 1 : 0);
