/**
 * Leaderboard ranking.
 *
 * Ranks are NEVER stored in the database — they are derived from score rows on
 * every read, so a score edit in the admin dashboard immediately reorders the
 * public leaderboard with no extra write path.
 *
 * Pure module: no relative imports, so it is directly testable under `node --test`.
 */

export type ScoringType = "points" | "icpc" | "jury";

export interface RankableRow {
  teamId: number;
  score: number;
  problemsSolved: number;
  penalty: number;
  timeSeconds: number;
}

export type Ranked<T> = T & { rank: number };

/**
 * Ordering keys per scoring model, most significant first.
 * `dir` is 1 for "higher is better", -1 for "lower is better".
 */
function sortKeys(scoring: ScoringType): Array<[keyof RankableRow, 1 | -1]> {
  if (scoring === "icpc") {
    // ICPC: solve count first, then penalty, then wall-clock time.
    return [
      ["problemsSolved", 1],
      ["penalty", -1],
      ["timeSeconds", -1],
      ["score", 1],
    ];
  }
  // points / jury: raw score first.
  return [
    ["score", 1],
    ["problemsSolved", 1],
    ["penalty", -1],
    ["timeSeconds", -1],
  ];
}

/** Comparator for `Array.prototype.sort` — best team first. */
export function compareRows(
  a: RankableRow,
  b: RankableRow,
  scoring: ScoringType = "points",
): number {
  for (const [key, dir] of sortKeys(scoring)) {
    const diff = (b[key] - a[key]) * dir;
    if (diff !== 0) return diff;
  }
  // Fully tied on every scoring key: stabilise by team id so output is
  // deterministic across requests (important for polling clients).
  return a.teamId - b.teamId;
}

/** True when two rows tie on every key that affects placement. */
export function isTie(a: RankableRow, b: RankableRow, scoring: ScoringType): boolean {
  return sortKeys(scoring).every(([key]) => a[key] === b[key]);
}

/**
 * Sorts rows and assigns standard competition ranks (1, 2, 2, 4 — tied teams
 * share a rank and the next rank skips ahead).
 */
export function rankRows<T extends RankableRow>(
  rows: readonly T[],
  scoring: ScoringType = "points",
): Array<Ranked<T>> {
  const sorted = [...rows].sort((a, b) => compareRows(a, b, scoring));

  const ranked: Array<Ranked<T>> = [];
  let currentRank = 0;

  for (let i = 0; i < sorted.length; i++) {
    const row = sorted[i]!;
    const previous = i > 0 ? sorted[i - 1]! : undefined;

    if (previous && isTie(row, previous, scoring)) {
      // Share the rank of the team above.
      currentRank = ranked[i - 1]!.rank;
    } else {
      currentRank = i + 1;
    }

    ranked.push({ ...row, rank: currentRank });
  }

  return ranked;
}

/**
 * Collapses per-event score rows into one aggregate row per team, used for the
 * "Overall TRIALATHON" leaderboard. Scores/solves/penalties sum across parts.
 */
export function aggregateOverall<T extends RankableRow>(
  rows: readonly T[],
): RankableRow[] {
  const totals = new Map<number, RankableRow>();

  for (const row of rows) {
    const existing = totals.get(row.teamId);
    if (existing) {
      existing.score += row.score;
      existing.problemsSolved += row.problemsSolved;
      existing.penalty += row.penalty;
      existing.timeSeconds += row.timeSeconds;
    } else {
      totals.set(row.teamId, {
        teamId: row.teamId,
        score: row.score,
        problemsSolved: row.problemsSolved,
        penalty: row.penalty,
        timeSeconds: row.timeSeconds,
      });
    }
  }

  return [...totals.values()];
}

/** Formats a penalty/elapsed duration as H:MM:SS for leaderboard display. */
export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return "—";
  const seconds = Math.floor(totalSeconds % 60);
  const minutes = Math.floor((totalSeconds / 60) % 60);
  const hours = Math.floor(totalSeconds / 3600);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${hours}:${pad(minutes)}:${pad(seconds)}`;
}
