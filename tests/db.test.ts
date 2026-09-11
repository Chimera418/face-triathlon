import test, { after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomBytes, randomInt } from "node:crypto";
import postgres from "postgres";

// `node --test` does not load .env.local the way `next dev`/`next build` do.
try {
  process.loadEnvFile(new URL("../.env.local", import.meta.url));
} catch {
  // No .env.local; the skip branch below handles a missing DATABASE_URL.
}

import {
  PUBLIC_ANNOUNCEMENTS,
  PUBLIC_PROBLEMS,
  PUBLIC_EVENTS,
  PUBLIC_LEADERBOARD_BY_EVENT,
  PUBLIC_SHORTLISTS,
  PUBLIC_RESULTS,
} from "../src/lib/domain/sql.ts";

/**
 * These tests need a real Postgres connection — Postgres has no equivalent of
 * spinning up a throwaway in-memory database the way `node:sqlite` did.
 *
 * Point `TEST_DATABASE_URL` (or `DATABASE_URL`) at any reachable Postgres —
 * including a live, already-populated Supabase project — and it is safe to
 * run against in two ways: every test runs inside a transaction that is
 * always rolled back (via a sentinel thrown at the end), so nothing a test
 * writes is ever actually committed; and every fixture row uses a random,
 * collision-proof slug/name/part-number/id, and every assertion checks for
 * the *presence or absence* of those specific rows rather than the exact
 * contents of a whole table — so pre-existing data (real demo rows, another
 * test's data) never makes a test pass or fail for the wrong reason.
 *
 * Without either variable set, the whole suite is skipped rather than failed,
 * so `npm test` still passes on a machine with no Postgres configured.
 */

const DATABASE_URL = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const SCHEMA = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");

if (!DATABASE_URL) {
  test("database tests skipped — set TEST_DATABASE_URL to run them", { skip: true }, () => {});
} else {
  const sql = postgres(DATABASE_URL, { prepare: false, onnotice: () => {} });

  await sql.unsafe(SCHEMA);

  /** Marks an intentional rollback — never a real failure. */
  class Rollback extends Error {}

  type Query = {
    run: (text: string, ...params: unknown[]) => Promise<readonly Record<string, unknown>[]>;
    one: <T = Record<string, unknown>>(text: string, ...params: unknown[]) => Promise<T>;
  };

  /**
   * Runs `fn` with a query helper bound to one transaction, then always rolls
   * it back. Nothing a test writes is ever visible outside its own run.
   */
  async function withTx(fn: (query: Query) => Promise<void>): Promise<void> {
    const toPositional = (text: string): string => {
      let i = 0;
      return text.replace(/\?/g, () => `$${++i}`);
    };

    try {
      await sql.begin(async (tx) => {
        const run = (text: string, ...params: unknown[]) =>
          tx.unsafe(toPositional(text), params as never[]);
        const one = async <T,>(text: string, ...params: unknown[]): Promise<T> => {
          const rows = await run(text, ...params);
          return rows[0] as T;
        };
        await fn({ run, one });
        throw new Rollback();
      });
    } catch (error) {
      if (!(error instanceof Rollback)) throw error;
    }
  }

  /** A short random token so fixture values never collide with real data or each other. */
  const tag = () => randomBytes(4).toString("hex");

  /**
   * Inserts a two-event, two-team fixture used by most tests below. Every
   * identifying value (slug, part number, names, codes) is randomised per
   * call, so this is safe to insert alongside whatever else already exists.
   */
  async function seedFixture(query: Query) {
    const t = tag();

    const eventA = await query.one<{ id: number; slug: string }>(
      `INSERT INTO events (name, slug, part_number, status, team_size_min, team_size_max,
                           leaderboard_visible, results_visible, problems_visible)
       VALUES (?, ?, ?, 'registration_open', 1, 3, 1, 0, 1)
       RETURNING id, slug`,
      `Test Coding ${t}`,
      `test-coding-${t}`,
      randomInt(100000, 999999),
    );
    const eventB = await query.one<{ id: number; slug: string }>(
      `INSERT INTO events (name, slug, part_number, status, problems_visible)
       VALUES (?, ?, ?, 'draft', 1)
       RETURNING id, slug`,
      `Test Draft ${t}`,
      `test-draft-${t}`,
      randomInt(100000, 999999),
    );
    const teamA = await query.one<{ id: number; name: string; registration_id: string; team_code: string }>(
      `INSERT INTO teams (team_name, registration_id, team_code, event_id)
       VALUES (?, ?, ?, ?)
       RETURNING id, team_name AS name, registration_id, team_code`,
      `Null Pointers ${t}`,
      `TRL-TEST-${t}A`,
      `TM-TEST-${t}A`,
      eventA.id,
    );
    const teamB = await query.one<{ id: number; name: string }>(
      `INSERT INTO teams (team_name, registration_id, team_code, event_id, status)
       VALUES (?, ?, ?, ?, 'disqualified')
       RETURNING id, team_name AS name`,
      `Ghost Team ${t}`,
      `TRL-TEST-${t}B`,
      `TM-TEST-${t}B`,
      eventA.id,
    );

    return { tag: t, eventA, eventB, teamA, teamB };
  }

  /* ------------------------------------------------------------ constraints -- */

  test("two teams cannot share a name within the same event", async () => {
    await withTx(async (query) => {
      const { eventA, teamA } = await seedFixture(query);
      await assert.rejects(
        query.run(
          `INSERT INTO teams (team_name, registration_id, team_code, event_id) VALUES (?, ?, ?, ?)`,
          teamA.name.toLowerCase(),
          `TRL-TEST-${tag()}C`,
          `TM-TEST-${tag()}C`,
          eventA.id,
        ),
        /duplicate key|unique/i,
      );
    });
  });

  test("the same team name is allowed in a different event", async () => {
    await withTx(async (query) => {
      const { eventB, teamA } = await seedFixture(query);
      await query.run(
        `INSERT INTO teams (team_name, registration_id, team_code, event_id) VALUES (?, ?, ?, ?)`,
        teamA.name,
        `TRL-TEST-${tag()}D`,
        `TM-TEST-${tag()}D`,
        eventB.id,
      );
      const row = await query.one<{ c: string }>(
        "SELECT COUNT(*) AS c FROM teams WHERE lower(team_name) = lower(?)",
        teamA.name,
      );
      assert.equal(Number(row.c), 2);
    });
  });

  test("registration ids and team codes are globally unique", async () => {
    await withTx(async (query) => {
      const { eventA, teamA } = await seedFixture(query);
      await assert.rejects(
        query.run(
          `INSERT INTO teams (team_name, registration_id, team_code, event_id) VALUES (?, ?, ?, ?)`,
          `Other ${tag()}`,
          teamA.registration_id,
          `TM-TEST-${tag()}E`,
          eventA.id,
        ),
        /duplicate key|unique/i,
      );
    });
  });

  test("one participant email cannot be repeated inside a team", async () => {
    await withTx(async (query) => {
      const { teamA } = await seedFixture(query);
      const add = (email: string) =>
        query.run(
          `INSERT INTO participants (team_id, name, college, email, phone)
           VALUES (?, 'Someone', 'A College', ?, '9876543210')`,
          teamA.id,
          email,
        );
      await add("dup@example.edu");
      await assert.rejects(add("DUP@example.edu"), /duplicate key|unique/i);
    });
  });

  test("a team can only hold one score row per event", async () => {
    await withTx(async (query) => {
      const { eventA, teamA } = await seedFixture(query);
      const add = () =>
        query.run("INSERT INTO scores (team_id, event_id, score) VALUES (?, ?, 10)", teamA.id, eventA.id);
      await add();
      await assert.rejects(add(), /duplicate key|unique/i);
    });
  });

  test("deleting a team cascades to its participants and scores", async () => {
    await withTx(async (query) => {
      const { eventA, teamA } = await seedFixture(query);
      await query.run(
        `INSERT INTO participants (team_id, name, college, email, phone)
         VALUES (?, 'A', 'B', 'a@b.com', '9876543210')`,
        teamA.id,
      );
      await query.run("INSERT INTO scores (team_id, event_id, score) VALUES (?, ?, 5)", teamA.id, eventA.id);

      await query.run("DELETE FROM teams WHERE id = ?", teamA.id);

      const participants = await query.one<{ c: string }>(
        "SELECT COUNT(*) AS c FROM participants WHERE team_id = ?",
        teamA.id,
      );
      const scores = await query.one<{ c: string }>(
        "SELECT COUNT(*) AS c FROM scores WHERE team_id = ?",
        teamA.id,
      );
      assert.equal(Number(participants.c), 0);
      assert.equal(Number(scores.c), 0);
    });
  });

  // Two independent tests, not one with two assertions: Postgres aborts the
  // whole transaction on the first error (unlike SQLite's more lenient
  // per-statement behaviour), so a second statement in the same transaction
  // would fail with "transaction is aborted" instead of exercising its own
  // CHECK constraint.
  test("an invalid team status is rejected by its CHECK constraint", async () => {
    await withTx(async (query) => {
      const { teamA } = await seedFixture(query);
      await assert.rejects(
        query.run("UPDATE teams SET status = 'president' WHERE id = ?", teamA.id),
        /check constraint/i,
      );
    });
  });

  test("an invalid problem difficulty is rejected by its CHECK constraint", async () => {
    await withTx(async (query) => {
      const { eventA } = await seedFixture(query);
      await assert.rejects(
        query.run(
          `INSERT INTO problem_statements (event_id, problem_code, title, difficulty)
           VALUES (?, 'X1', 'T', 'impossible')`,
          eventA.id,
        ),
        /check constraint/i,
      );
    });
  });

  /* ------------------------------------------------------------- visibility -- */

  test("draft announcements are hidden and published ones are visible", async () => {
    await withTx(async (query) => {
      const t = tag();
      const liveTitle = `Live ${t}`;
      const draftTitle = `Draft ${t}`;
      await query.run(
        "INSERT INTO announcements (title, content, published, published_at) VALUES (?, 'x', 1, '2026-01-01')",
        liveTitle,
      );
      await query.run(
        "INSERT INTO announcements (title, content, published) VALUES (?, 'y', 0)",
        draftTitle,
      );

      const titles = (await query.run(PUBLIC_ANNOUNCEMENTS)).map((r) => r.title);
      assert.ok(titles.includes(liveTitle), "published announcement should be visible");
      assert.ok(!titles.includes(draftTitle), "draft announcement should stay hidden");
    });
  });

  test("pinned announcements are listed before an older, unpinned one", async () => {
    await withTx(async (query) => {
      const t = tag();
      const newerTitle = `Newer ${t}`;
      const pinnedTitle = `Pinned ${t}`;
      // Deliberately older than the unpinned row — pinning must still win.
      await query.run(
        "INSERT INTO announcements (title, content, published, published_at) VALUES (?, 'x', 1, '2026-02-01')",
        newerTitle,
      );
      await query.run(
        "INSERT INTO announcements (title, content, published, pinned, published_at) VALUES (?, 'x', 1, 1, '2020-01-01')",
        pinnedTitle,
      );

      const rows = await query.run(PUBLIC_ANNOUNCEMENTS);
      const pinnedIndex = rows.findIndex((r) => r.title === pinnedTitle);
      const newerIndex = rows.findIndex((r) => r.title === newerTitle);
      assert.ok(pinnedIndex !== -1 && newerIndex !== -1, "both fixture rows should be visible");
      assert.ok(pinnedIndex < newerIndex, "the pinned row should sort ahead of the newer, unpinned one");
    });
  });

  test("unpublished problem statements are not exposed publicly", async () => {
    await withTx(async (query) => {
      const { eventA } = await seedFixture(query);
      await query.run(
        `INSERT INTO problem_statements (event_id, problem_code, title, published, status)
         VALUES (?, 'P1-01', 'Released', 1, 'active')`,
        eventA.id,
      );
      await query.run(
        `INSERT INTO problem_statements (event_id, problem_code, title, published, status)
         VALUES (?, 'P1-02', 'Unreleased', 0, 'upcoming')`,
        eventA.id,
      );

      const titles = (await query.run(PUBLIC_PROBLEMS))
        .filter((r) => r.event_slug === eventA.slug)
        .map((r) => r.title);
      assert.deepEqual(titles, ["Released"]);
    });
  });

  test("switching an event's problem visibility off hides its published problems", async () => {
    await withTx(async (query) => {
      const { eventA } = await seedFixture(query);
      await query.run(
        `INSERT INTO problem_statements (event_id, problem_code, title, published, status)
         VALUES (?, 'P1-01', 'Released', 1, 'active')`,
        eventA.id,
      );
      const forEventA = (rows: readonly Record<string, unknown>[]) =>
        rows.filter((r) => r.event_slug === eventA.slug);

      assert.equal(forEventA(await query.run(PUBLIC_PROBLEMS)).length, 1);

      await query.run("UPDATE events SET problems_visible = 0 WHERE id = ?", eventA.id);
      assert.equal(forEventA(await query.run(PUBLIC_PROBLEMS)).length, 0);
    });
  });

  test("draft events never reach the public site", async () => {
    await withTx(async (query) => {
      const { eventA, eventB } = await seedFixture(query);
      const slugs = (await query.run(PUBLIC_EVENTS)).map((r) => r.slug);
      assert.ok(slugs.includes(eventA.slug), "the non-draft fixture event should be public");
      assert.ok(!slugs.includes(eventB.slug), "the draft fixture event should stay hidden");
    });
  });

  test("the leaderboard excludes disqualified teams and respects visibility", async () => {
    await withTx(async (query) => {
      const { eventA, teamA, teamB } = await seedFixture(query);
      await query.run("INSERT INTO scores (team_id, event_id, score) VALUES (?, ?, 100)", teamA.id, eventA.id);
      await query.run("INSERT INTO scores (team_id, event_id, score) VALUES (?, ?, 500)", teamB.id, eventA.id);

      const rows = await query.run(PUBLIC_LEADERBOARD_BY_EVENT, eventA.slug);
      assert.deepEqual(rows.map((r) => r.team_name), [teamA.name]);

      await query.run("UPDATE events SET leaderboard_visible = 0 WHERE id = ?", eventA.id);
      assert.equal((await query.run(PUBLIC_LEADERBOARD_BY_EVENT, eventA.slug)).length, 0);
    });
  });

  test("shortlists stay private until published", async () => {
    await withTx(async (query) => {
      const { eventA, teamA } = await seedFixture(query);
      await query.run(
        "INSERT INTO shortlists (event_id, team_id, status, published) VALUES (?, ?, 'shortlisted', 0)",
        eventA.id,
        teamA.id,
      );
      const names = (rows: readonly Record<string, unknown>[]) => rows.map((r) => r.team_name);

      assert.ok(!names(await query.run(PUBLIC_SHORTLISTS)).includes(teamA.name));

      await query.run("UPDATE shortlists SET published = 1 WHERE event_id = ? AND team_id = ?", eventA.id, teamA.id);
      assert.ok(names(await query.run(PUBLIC_SHORTLISTS)).includes(teamA.name));
    });
  });

  test("results require both the row and the event to be released", async () => {
    await withTx(async (query) => {
      const { eventA, teamA } = await seedFixture(query);
      await query.run(
        "INSERT INTO results (event_id, team_id, position, published) VALUES (?, ?, 1, 1)",
        eventA.id,
        teamA.id,
      );
      const names = (rows: readonly Record<string, unknown>[]) => rows.map((r) => r.team_name);

      // Event results_visible is 0 in the fixture.
      assert.ok(!names(await query.run(PUBLIC_RESULTS)).includes(teamA.name));

      await query.run("UPDATE events SET results_visible = 1 WHERE id = ?", eventA.id);
      assert.ok(names(await query.run(PUBLIC_RESULTS)).includes(teamA.name));
    });
  });

  after(async () => {
    await sql.end();
  });
}
