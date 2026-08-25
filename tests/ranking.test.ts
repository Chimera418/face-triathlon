import test from "node:test";
import assert from "node:assert/strict";
import {
  rankRows,
  aggregateOverall,
  formatDuration,
  type RankableRow,
} from "../src/lib/domain/ranking.ts";

const row = (
  teamId: number,
  score: number,
  problemsSolved = 0,
  penalty = 0,
  timeSeconds = 0,
): RankableRow => ({ teamId, score, problemsSolved, penalty, timeSeconds });

test("ranks teams by score, highest first", () => {
  const ranked = rankRows([row(1, 50), row(2, 90), row(3, 70)]);
  assert.deepEqual(
    ranked.map((r) => [r.teamId, r.rank]),
    [
      [2, 1],
      [3, 2],
      [1, 3],
    ],
  );
});

test("fully tied teams share a rank and the next rank skips (1,2,2,4)", () => {
  const ranked = rankRows([row(1, 100), row(2, 80), row(3, 80), row(4, 60)]);
  assert.deepEqual(
    ranked.map((r) => r.rank),
    [1, 2, 2, 4],
  );
});

test("equal score is broken by problems solved, then penalty, then time", () => {
  const ranked = rankRows([
    row(1, 80, 3, 100, 500),
    row(2, 80, 4, 900, 900), // more solves wins despite worse penalty
    row(3, 80, 3, 50, 900), // lower penalty beats team 1
  ]);
  assert.deepEqual(
    ranked.map((r) => r.teamId),
    [2, 3, 1],
  );
  assert.deepEqual(
    ranked.map((r) => r.rank),
    [1, 2, 3],
  );
});

test("icpc scoring ranks by solve count then penalty, ignoring raw score first", () => {
  const ranked = rankRows(
    [
      row(1, 999, 2, 10, 10), // huge score, fewer solves
      row(2, 1, 5, 300, 400),
      row(3, 1, 5, 120, 400), // same solves, lower penalty wins
    ],
    "icpc",
  );
  assert.deepEqual(
    ranked.map((r) => r.teamId),
    [3, 2, 1],
  );
});

test("ranking is deterministic for teams tied on every key", () => {
  const first = rankRows([row(9, 10), row(4, 10), row(7, 10)]);
  const second = rankRows([row(7, 10), row(9, 10), row(4, 10)]);
  assert.deepEqual(
    first.map((r) => r.teamId),
    second.map((r) => r.teamId),
  );
  // All tied, so everyone shares rank 1.
  assert.deepEqual(
    first.map((r) => r.rank),
    [1, 1, 1],
  );
});

test("a score update reorders the leaderboard with no stored rank", () => {
  const before = rankRows([row(1, 100), row(2, 40)]);
  assert.equal(before[0]!.teamId, 1);

  const after = rankRows([row(1, 100), row(2, 250)]);
  assert.equal(after[0]!.teamId, 2);
  assert.equal(after[0]!.rank, 1);
});

test("empty input produces an empty leaderboard", () => {
  assert.deepEqual(rankRows([]), []);
});

test("overall standings sum each team's rows across parts", () => {
  const totals = aggregateOverall([
    row(1, 100, 3, 20, 600),
    row(1, 50, 2, 10, 300),
    row(2, 80, 1, 5, 100),
  ]);
  const team1 = totals.find((t) => t.teamId === 1)!;
  assert.equal(team1.score, 150);
  assert.equal(team1.problemsSolved, 5);
  assert.equal(team1.penalty, 30);
  assert.equal(team1.timeSeconds, 900);
  assert.equal(totals.length, 2);
});

test("aggregate does not mutate the input rows", () => {
  const rows = [row(1, 10), row(1, 5)];
  aggregateOverall(rows);
  assert.equal(rows[0]!.score, 10);
});

test("formatDuration renders H:MM:SS and a dash for nothing", () => {
  assert.equal(formatDuration(3661), "1:01:01");
  assert.equal(formatDuration(59), "0:00:59");
  assert.equal(formatDuration(0), "—");
});
