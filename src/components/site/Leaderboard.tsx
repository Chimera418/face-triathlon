"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { RefreshCw, Trophy } from "lucide-react";

import { Button, EmptyState, ErrorState, TH, TD, TableWrap, TableSkeleton, cx } from "@/components/ui";
import { formatDuration } from "@/lib/domain/ranking";
import { formatScore, timeAgo } from "@/lib/format";
import type { LeaderboardPayload } from "@/lib/types";

const POLL_MS = 10_000;

interface Scope {
  slug: string;
  name: string;
}

const RANK_STYLES: Record<number, string> = {
  1: "text-accent",
  2: "text-ink",
  3: "text-part3",
};

export function Leaderboard({
  initial,
  scopes,
  scope,
  compact = false,
}: {
  initial: LeaderboardPayload;
  scopes: Scope[];
  scope: string;
  compact?: boolean;
}) {
  const [data, setData] = useState<LeaderboardPayload>(initial);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  // Seeded from the payload so server and client render the same "ago" string
  // on first paint; the interval below then advances it in the browser only.
  const [now, setNow] = useState(() => Date.parse(initial.generatedAt) || 0);

  // Previous scores, so a row can flash when its number actually changes.
  const previous = useRef(new Map<number, number>());
  const [changed, setChanged] = useState<Set<number>>(new Set());

  useEffect(() => {
    setData(initial);
    previous.current = new Map(initial.entries.map((entry) => [entry.teamId, entry.score]));
  }, [initial]);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const response = await fetch(`/api/leaderboard?scope=${encodeURIComponent(scope)}`, {
        cache: "no-store",
      });
      if (!response.ok) throw new Error(`Request failed (${response.status})`);

      const next = (await response.json()) as LeaderboardPayload;

      const moved = new Set<number>();
      for (const entry of next.entries) {
        const before = previous.current.get(entry.teamId);
        if (before !== undefined && before !== entry.score) moved.add(entry.teamId);
      }
      previous.current = new Map(next.entries.map((entry) => [entry.teamId, entry.score]));

      setData(next);
      setChanged(moved);
      setError(null);
      if (moved.size > 0) {
        // Clear the highlight once the flash animation has finished.
        setTimeout(() => setChanged(new Set()), 1600);
      }
    } catch {
      setError("Could not refresh the leaderboard.");
    } finally {
      setRefreshing(false);
    }
  }, [scope]);

  // Poll while the tab is visible; stop entirely when it is hidden.
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | null = null;

    const start = () => {
      if (timer) return;
      timer = setInterval(() => void load(), POLL_MS);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };

    const onVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        void load();
        start();
      }
    };

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [load]);

  // Re-render once a second so every "ago" label stays honest.
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const entries = compact ? data.entries.slice(0, 5) : data.entries;
  const showsPenalty = data.scoringType === "icpc";

  return (
    <div>
      {/* Scope tabs — one per event with a public leaderboard, plus Overall. */}
      {scopes.length > 0 && !compact ? (
        <div
          className="flex flex-wrap gap-1.5 mb-5"
          role="tablist"
          aria-label="Leaderboard scope"
        >
          {[{ slug: "overall", name: "Overall" }, ...scopes].map((item) => (
            <Link
              key={item.slug}
              href={`/leaderboard?scope=${item.slug}`}
              role="tab"
              aria-selected={item.slug === scope}
              scroll={false}
              className={cx(
                "px-3 py-2 rounded-[3px] text-[0.8125rem] border transition-colors",
                item.slug === scope
                  ? "border-accent/45 bg-accent/10 text-accent"
                  : "border-line text-ink-dim hover:text-ink hover:border-line-strong",
              )}
            >
              {item.name}
            </Link>
          ))}
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-3 mb-3">
        <p className="font-mono text-[0.6875rem] text-ink-faint" aria-live="polite">
          <span className="sr-only">Leaderboard </span>
          Last updated {timeAgo(data.generatedAt, now)}
          {data.lastScoreUpdate ? ` · last score change ${timeAgo(data.lastScoreUpdate, now)}` : ""}
        </p>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => void load()}
          disabled={refreshing}
          aria-label="Refresh leaderboard now"
        >
          <RefreshCw className={cx("size-3.5", refreshing && "animate-spin")} aria-hidden="true" />
          <span className="hidden sm:inline">Refresh</span>
        </Button>
      </div>

      {error ? (
        <ErrorState
          title="Leaderboard is out of date"
          description={error}
          onRetry={() => void load()}
          className="mb-4"
        />
      ) : null}

      {entries.length === 0 ? (
        <EmptyState
          icon={<Trophy className="size-6" />}
          title="No leaderboard data available"
          description="Scores appear here as soon as the organisers publish them."
        />
      ) : (
        <>
          {/* Desktop / tablet: real table, scrolls inside its own box. */}
          <TableWrap className="hidden sm:block">
            <table className="w-full border-collapse min-w-[38rem]">
              <caption className="sr-only">
                {data.eventName} standings, updated automatically
              </caption>
              <thead>
                <tr>
                  <TH scope="col" className="w-16">Rank</TH>
                  <TH scope="col">Team</TH>
                  <TH scope="col" className="text-right">Score</TH>
                  <TH scope="col" className="text-right">Solved</TH>
                  {showsPenalty ? (
                    <TH scope="col" className="text-right">Penalty</TH>
                  ) : (
                    <TH scope="col" className="text-right">Time</TH>
                  )}
                  <TH scope="col" className="text-right">Updated</TH>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr
                    key={`${entry.teamId}-${entry.teamCode}`}
                    className={cx(
                      "transition-colors hover:bg-elevated/60",
                      entry.rank <= 3 && "bg-white/[0.015]",
                      changed.has(entry.teamId) && "animate-flash",
                    )}
                  >
                    <TD>
                      <span
                        className={cx(
                          "font-mono font-semibold tabular-nums",
                          RANK_STYLES[entry.rank] ?? "text-ink-dim",
                        )}
                      >
                        {entry.rank === 1 ? "01" : String(entry.rank).padStart(2, "0")}
                      </span>
                    </TD>
                    <TD>
                      <div className="flex items-center gap-2.5">
                        {entry.rank <= 3 ? (
                          <Trophy
                            className={cx("size-3.5 shrink-0", RANK_STYLES[entry.rank])}
                            aria-label={`Rank ${entry.rank}`}
                          />
                        ) : null}
                        <span className="font-medium">{entry.teamName}</span>
                        <span className="font-mono text-[0.625rem] text-ink-faint">
                          {entry.teamCode}
                        </span>
                      </div>
                    </TD>
                    <TD className="text-right font-mono font-semibold tabular-nums">
                      {formatScore(entry.score)}
                    </TD>
                    <TD className="text-right font-mono tabular-nums text-ink-dim">
                      {entry.problemsSolved}
                    </TD>
                    <TD className="text-right font-mono tabular-nums text-ink-dim">
                      {showsPenalty ? entry.penalty : formatDuration(entry.timeSeconds)}
                    </TD>
                    <TD className="text-right font-mono text-[0.6875rem] text-ink-faint">
                      {timeAgo(entry.updatedAt, now)}
                    </TD>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>

          {/* Mobile: the same data as stacked cards rather than a squeezed table. */}
          <ul className="sm:hidden space-y-2">
            {entries.map((entry) => (
              <li
                key={`${entry.teamId}-${entry.teamCode}`}
                className={cx(
                  "border border-line bg-panel rounded-[4px] p-4",
                  entry.rank <= 3 && "border-line-strong",
                  changed.has(entry.teamId) && "animate-flash",
                )}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cx(
                      "font-mono text-lg font-bold tabular-nums",
                      RANK_STYLES[entry.rank] ?? "text-ink-faint",
                    )}
                  >
                    {String(entry.rank).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate">{entry.teamName}</p>
                    <p className="font-mono text-[0.625rem] text-ink-faint">{entry.teamCode}</p>
                  </div>
                  <span className="font-mono text-lg font-semibold tabular-nums">
                    {formatScore(entry.score)}
                  </span>
                </div>
                <dl className="mt-3 pt-3 border-t border-line grid grid-cols-3 gap-2 text-center">
                  <div>
                    <dt className="font-mono text-[0.5625rem] uppercase tracking-[0.14em] text-ink-faint">
                      Solved
                    </dt>
                    <dd className="font-mono text-sm tabular-nums">{entry.problemsSolved}</dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[0.5625rem] uppercase tracking-[0.14em] text-ink-faint">
                      {showsPenalty ? "Penalty" : "Time"}
                    </dt>
                    <dd className="font-mono text-sm tabular-nums">
                      {showsPenalty ? entry.penalty : formatDuration(entry.timeSeconds)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-[0.5625rem] uppercase tracking-[0.14em] text-ink-faint">
                      Updated
                    </dt>
                    <dd className="font-mono text-sm">{timeAgo(entry.updatedAt, now)}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function LeaderboardSkeleton() {
  return <TableSkeleton rows={6} cols={5} />;
}
