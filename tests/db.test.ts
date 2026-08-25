import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import {
  PUBLIC_ANNOUNCEMENTS,
  PUBLIC_PROBLEMS,
  PUBLIC_EVENTS,
  PUBLIC_LEADERBOARD_BY_EVENT,
  PUBLIC_SHORTLISTS,
  PUBLIC_RESULTS,
} from "../src/lib/domain/sql.ts";

const SCHEMA = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");

/** A fresh in-memory database with the real schema and a minimal fixture. */
function freshDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);

  db.prepare(
    `INSERT INTO events (id, name, slug, part_number, status, team_size_min, team_size_max,
                         leaderboard_visible, results_visible, problems_visible)
     VALUES (1, 'Coding Competition', 'coding-competition', 1, 'registration_open', 1, 3, 1, 0, 1)`,
  ).run();
  db.prepare(
    `INSERT INTO events (id, name, slug, part_number, status, problems_visible)
     VALUES (2, 'Hidden Draft Event', 'hidden-event', 2, 'draft', 1)`,
  ).run();

  db.prepare(
    `INSERT INTO teams (id, team_name, registration_id, team_code, event_id)
     VALUES (1, 'Null Pointers', 'TRL-26-AAAAAA', 'TM-P1-0001', 1)`,
  ).run();
  db.prepare(
    `INSERT INTO teams (id, team_name, registration_id, team_code, event_id, status)
     VALUES (2, 'Ghost Team', 'TRL-26-BBBBBB', 'TM-P1-0002', 1, 'disqualified')`,
  ).run();

  return db;
}

/* ------------------------------------------------------------ constraints -- */

test("two teams cannot share a name within the same event", () => {
  const db = freshDb();
  const insert = () =>
    db
      .prepare(
        `INSERT INTO teams (team_name, registration_id, team_code, event_id)
         VALUES ('null pointers', 'TRL-26-CCCCCC', 'TM-P1-0003', 1)`,
      )
      .run();
  assert.throws(insert, /UNIQUE|constraint/i);
  db.close();
});

test("the same team name is allowed in a different event", () => {
  const db = freshDb();
  db.prepare(
    `INSERT INTO teams (team_name, registration_id, team_code, event_id)
     VALUES ('Null Pointers', 'TRL-26-DDDDDD', 'TM-P2-0001', 2)`,
  ).run();
  assert.equal(db.prepare("SELECT count(*) c FROM teams").get()!.c, 3);
  db.close();
});

test("registration ids and team codes are globally unique", () => {
  const db = freshDb();
  assert.throws(
    () =>
      db
        .prepare(
          `INSERT INTO teams (team_name, registration_id, team_code, event_id)
           VALUES ('Other', 'TRL-26-AAAAAA', 'TM-P1-0009', 1)`,
        )
        .run(),
    /UNIQUE|constraint/i,
  );
  db.close();
});

test("one participant email cannot be repeated inside a team", () => {
  const db = freshDb();
  const add = (email: string) =>
    db
      .prepare(
        `INSERT INTO participants (team_id, name, college, email, phone)
         VALUES (1, 'Someone', 'A College', ?, '9876543210')`,
      )
      .run(email);
  add("dup@example.edu");
  assert.throws(() => add("DUP@example.edu"), /UNIQUE|constraint/i);
  db.close();
});

test("a team can only hold one score row per event", () => {
  const db = freshDb();
  const add = () =>
    db.prepare("INSERT INTO scores (team_id, event_id, score) VALUES (1, 1, 10)").run();
  add();
  assert.throws(add, /UNIQUE|constraint/i);
  db.close();
});

test("deleting a team cascades to its participants and scores", () => {
  const db = freshDb();
  db.exec("PRAGMA foreign_keys = ON");
  db.prepare(
    `INSERT INTO participants (team_id, name, college, email, phone)
     VALUES (1, 'A', 'B', 'a@b.com', '9876543210')`,
  ).run();
  db.prepare("INSERT INTO scores (team_id, event_id, score) VALUES (1, 1, 5)").run();

  db.prepare("DELETE FROM teams WHERE id = 1").run();

  assert.equal(db.prepare("SELECT count(*) c FROM participants").get()!.c, 0);
  assert.equal(db.prepare("SELECT count(*) c FROM scores").get()!.c, 0);
  db.close();
});

test("invalid enum-like values are rejected by CHECK constraints", () => {
  const db = freshDb();
  assert.throws(
    () => db.prepare("UPDATE teams SET status = 'president' WHERE id = 1").run(),
    /CHECK|constraint/i,
  );
  assert.throws(
    () =>
      db
        .prepare(
          `INSERT INTO problem_statements (event_id, problem_code, title, difficulty)
           VALUES (1, 'X1', 'T', 'impossible')`,
        )
        .run(),
    /CHECK|constraint/i,
  );
  db.close();
});

/* ------------------------------------------------------------- visibility -- */

test("draft announcements are hidden and published ones are visible", () => {
  const db = freshDb();
  db.prepare(
    "INSERT INTO announcements (title, content, published, published_at) VALUES ('Live', 'x', 1, '2026-01-01')",
  ).run();
  db.prepare("INSERT INTO announcements (title, content, published) VALUES ('Draft', 'y', 0)").run();

  const rows = db.prepare(PUBLIC_ANNOUNCEMENTS).all();
  assert.deepEqual(rows.map((r) => r.title), ["Live"]);
  db.close();
});

test("pinned announcements are listed first", () => {
  const db = freshDb();
  db.prepare(
    "INSERT INTO announcements (title, content, published, published_at) VALUES ('Newer', 'x', 1, '2026-02-01')",
  ).run();
  db.prepare(
    "INSERT INTO announcements (title, content, published, pinned, published_at) VALUES ('Pinned', 'x', 1, 1, '2026-01-01')",
  ).run();

  assert.equal(db.prepare(PUBLIC_ANNOUNCEMENTS).all()[0]!.title, "Pinned");
  db.close();
});

test("unpublished problem statements are not exposed publicly", () => {
  const db = freshDb();
  db.prepare(
    `INSERT INTO problem_statements (event_id, problem_code, title, published, status)
     VALUES (1, 'P1-01', 'Released', 1, 'active')`,
  ).run();
  db.prepare(
    `INSERT INTO problem_statements (event_id, problem_code, title, published, status)
     VALUES (1, 'P1-02', 'Unreleased', 0, 'upcoming')`,
  ).run();

  const titles = db.prepare(PUBLIC_PROBLEMS).all().map((r) => r.title);
  assert.deepEqual(titles, ["Released"]);
  db.close();
});

test("switching an event's problem visibility off hides its published problems", () => {
  const db = freshDb();
  db.prepare(
    `INSERT INTO problem_statements (event_id, problem_code, title, published, status)
     VALUES (1, 'P1-01', 'Released', 1, 'active')`,
  ).run();
  assert.equal(db.prepare(PUBLIC_PROBLEMS).all().length, 1);

  db.prepare("UPDATE events SET problems_visible = 0 WHERE id = 1").run();
  assert.equal(db.prepare(PUBLIC_PROBLEMS).all().length, 0);
  db.close();
});

test("draft events never reach the public site", () => {
  const db = freshDb();
  const slugs = db.prepare(PUBLIC_EVENTS).all().map((r) => r.slug);
  assert.deepEqual(slugs, ["coding-competition"]);
  db.close();
});

test("the leaderboard excludes disqualified teams and respects visibility", () => {
  const db = freshDb();
  db.prepare("INSERT INTO scores (team_id, event_id, score) VALUES (1, 1, 100)").run();
  db.prepare("INSERT INTO scores (team_id, event_id, score) VALUES (2, 1, 500)").run();

  const rows = db.prepare(PUBLIC_LEADERBOARD_BY_EVENT).all("coding-competition");
  assert.deepEqual(rows.map((r) => r.team_name), ["Null Pointers"]);

  db.prepare("UPDATE events SET leaderboard_visible = 0 WHERE id = 1").run();
  assert.equal(db.prepare(PUBLIC_LEADERBOARD_BY_EVENT).all("coding-competition").length, 0);
  db.close();
});

test("shortlists stay private until published", () => {
  const db = freshDb();
  db.prepare(
    "INSERT INTO shortlists (event_id, team_id, status, published) VALUES (1, 1, 'shortlisted', 0)",
  ).run();
  assert.equal(db.prepare(PUBLIC_SHORTLISTS).all().length, 0);

  db.prepare("UPDATE shortlists SET published = 1").run();
  assert.equal(db.prepare(PUBLIC_SHORTLISTS).all().length, 1);
  db.close();
});

test("results require both the row and the event to be released", () => {
  const db = freshDb();
  db.prepare(
    "INSERT INTO results (event_id, team_id, position, published) VALUES (1, 1, 1, 1)",
  ).run();
  // Event results_visible is 0 in the fixture.
  assert.equal(db.prepare(PUBLIC_RESULTS).all().length, 0);

  db.prepare("UPDATE events SET results_visible = 1 WHERE id = 1").run();
  assert.equal(db.prepare(PUBLIC_RESULTS).all().length, 1);
  db.close();
});
