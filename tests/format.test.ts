import test from "node:test";
import assert from "node:assert/strict";
import {
  formatDate,
  formatDateTime,
  formatDateRange,
  timeAgo,
  teamSizeLabel,
} from "../src/lib/format.ts";

/**
 * Every stored timestamp shape must format. SQLite's `datetime('now')` returns
 * "YYYY-MM-DD HH:MM:SS" (a space, no zone), which is easy to mis-parse into
 * "TBA" on a confirmation slip — hence the explicit cases below.
 */

test("formats a date-only value", () => {
  assert.equal(formatDate("2026-08-16"), "16 Aug 2026");
});

test("formats a SQLite datetime('now') value", () => {
  assert.equal(formatDate("2026-08-25 08:20:15"), "25 Aug 2026");
  assert.equal(formatDateTime("2026-08-25 08:20:15"), "25 Aug 2026, 08:20");
});

test("formats a full ISO timestamp", () => {
  assert.equal(formatDate("2026-09-13T09:00:00.000Z"), "13 Sept 2026");
  assert.equal(formatDateTime("2026-09-13T09:00:00Z"), "13 Sept 2026, 09:00");
});

test("formats the datetime-local value an admin form submits", () => {
  assert.equal(formatDateTime("2026-10-09T14:30"), "9 Oct 2026, 14:30");
});

test("falls back for empty and unparseable values", () => {
  assert.equal(formatDate(null), "TBA");
  assert.equal(formatDate(""), "TBA");
  assert.equal(formatDate("   "), "TBA");
  assert.equal(formatDate("not-a-date"), "TBA");
  assert.equal(formatDate(undefined, "Not scheduled"), "Not scheduled");
});

test("date ranges collapse when both ends match", () => {
  assert.equal(formatDateRange("2026-08-16", "2026-10-10"), "16 Aug 2026 – 10 Oct 2026");
  assert.equal(formatDateRange("2026-08-16", "2026-08-16"), "16 Aug 2026");
  assert.equal(formatDateRange(undefined, undefined), "Dates to be announced");
});

test("timeAgo handles SQLite timestamps and stays coarse", () => {
  const now = Date.parse("2026-08-25T12:00:00Z");
  assert.equal(timeAgo("2026-08-25 11:59:58", now), "just now");
  assert.equal(timeAgo("2026-08-25 11:59:30", now), "30s ago");
  assert.equal(timeAgo("2026-08-25 11:45:00", now), "15m ago");
  assert.equal(timeAgo("2026-08-25 09:00:00", now), "3h ago");
  assert.equal(timeAgo("2026-08-20 12:00:00", now), "5d ago");
  assert.equal(timeAgo(null, now), "never");
});

test("timeAgo never reports a negative duration for clock skew", () => {
  const now = Date.parse("2026-08-25T12:00:00Z");
  assert.equal(timeAgo("2026-08-25T12:00:30Z", now), "just now");
});

test("team size labels read naturally", () => {
  assert.equal(teamSizeLabel(2, 4), "2–4 members");
  assert.equal(teamSizeLabel(1, 1), "1 member");
  assert.equal(teamSizeLabel(3, 3), "3 members");
});
