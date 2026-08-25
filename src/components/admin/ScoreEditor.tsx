"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Search } from "lucide-react";

import { Button, Input, Select, TD, TH, TableWrap, EmptyState, cx } from "@/components/ui";
import { timeAgo } from "@/lib/format";

interface ScoreRow {
  team_id: number;
  event_id: number;
  team_name: string;
  team_code: string;
  event_name: string;
  event_slug: string;
  score: number;
  problems_solved: number;
  penalty: number;
  time_seconds: number;
  updated_at: string | null;
}

interface Draft {
  score: string;
  problemsSolved: string;
  penalty: string;
  timeSeconds: string;
}

/**
 * Inline score entry.
 *
 * Each row saves independently to `/api/admin/scores`, which upserts the score
 * and lets the public leaderboard recompute ranks on its next poll — no
 * frontend change or manual rank entry involved.
 */
export function ScoreEditor({
  rows,
  events,
}: {
  rows: ScoreRow[];
  events: Array<{ slug: string; name: string }>;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [eventFilter, setEventFilter] = useState("");
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const key = (row: ScoreRow) => `${row.team_id}:${row.event_id}`;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (eventFilter && row.event_slug !== eventFilter) return false;
      if (!needle) return true;
      return `${row.team_name} ${row.team_code}`.toLowerCase().includes(needle);
    });
  }, [rows, query, eventFilter]);

  function draftFor(row: ScoreRow): Draft {
    return (
      drafts[key(row)] ?? {
        score: String(row.score),
        problemsSolved: String(row.problems_solved),
        penalty: String(row.penalty),
        timeSeconds: String(row.time_seconds),
      }
    );
  }

  function setDraft(row: ScoreRow, patch: Partial<Draft>) {
    const id = key(row);
    setDrafts((current) => ({ ...current, [id]: { ...draftFor(row), ...patch } }));
    setSavedKey(null);
  }

  async function save(row: ScoreRow) {
    const id = key(row);
    const draft = draftFor(row);

    setSavingKey(id);
    setError(null);

    try {
      const response = await fetch("/api/admin/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamId: row.team_id,
          eventId: row.event_id,
          score: Number(draft.score || 0),
          problemsSolved: Number(draft.problemsSolved || 0),
          penalty: Number(draft.penalty || 0),
          timeSeconds: Number(draft.timeSeconds || 0),
        }),
      });

      if (!response.ok) {
        const result = (await response.json()) as { error?: string };
        setError(result.error ?? "Could not save that score.");
        return;
      }

      setSavedKey(id);
      router.refresh();
    } catch {
      setError("Could not reach the server.");
    } finally {
      setSavingKey(null);
    }
  }

  const dirty = (row: ScoreRow): boolean => {
    const draft = drafts[key(row)];
    if (!draft) return false;
    return (
      Number(draft.score) !== row.score ||
      Number(draft.problemsSolved) !== row.problems_solved ||
      Number(draft.penalty) !== row.penalty ||
      Number(draft.timeSeconds) !== row.time_seconds
    );
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-ink-faint"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search team…"
            aria-label="Search teams"
            className="pl-9"
          />
        </div>

        <Select
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
          aria-label="Filter by event"
          className="max-w-56"
        >
          <option value="">All events</option>
          {events.map((event) => (
            <option key={event.slug} value={event.slug}>
              {event.name}
            </option>
          ))}
        </Select>
      </div>

      {error ? (
        <p role="alert" className="mb-4 border border-danger/40 bg-danger/5 rounded-[3px] px-3 py-2 text-[0.8125rem] text-danger">
          {error}
        </p>
      ) : null}

      {filtered.length === 0 ? (
        <EmptyState
          title="No teams to score"
          description="Teams appear here once they register for an event."
        />
      ) : (
        <TableWrap>
          <table className="w-full border-collapse min-w-[52rem]">
            <caption className="sr-only">Score entry</caption>
            <thead>
              <tr>
                <TH scope="col">Team</TH>
                <TH scope="col">Event</TH>
                <TH scope="col" className="w-28">Score</TH>
                <TH scope="col" className="w-24">Solved</TH>
                <TH scope="col" className="w-24">Penalty</TH>
                <TH scope="col" className="w-28">Time (s)</TH>
                <TH scope="col" className="w-32">Updated</TH>
                <TH scope="col" className="text-right w-24">Save</TH>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const id = key(row);
                const draft = draftFor(row);
                const changed = dirty(row);

                return (
                  <tr
                    key={id}
                    className={cx("transition-colors", changed ? "bg-accent/[0.04]" : "hover:bg-elevated/60")}
                  >
                    <TD>
                      <span className="font-medium">{row.team_name}</span>
                      <span className="block font-mono text-[0.625rem] text-ink-faint">
                        {row.team_code}
                      </span>
                    </TD>
                    <TD className="text-ink-dim text-[0.8125rem]">{row.event_name}</TD>

                    {(
                      [
                        ["score", draft.score],
                        ["problemsSolved", draft.problemsSolved],
                        ["penalty", draft.penalty],
                        ["timeSeconds", draft.timeSeconds],
                      ] as const
                    ).map(([name, value]) => (
                      <TD key={name}>
                        <Input
                          type="number"
                          value={value}
                          onChange={(e) => setDraft(row, { [name]: e.target.value } as Partial<Draft>)}
                          aria-label={`${name} for ${row.team_name}`}
                          className="h-8 text-[0.8125rem] font-mono"
                        />
                      </TD>
                    ))}

                    <TD className="font-mono text-[0.6875rem] text-ink-faint">
                      {row.updated_at ? timeAgo(row.updated_at) : "never"}
                    </TD>
                    <TD className="text-right">
                      <Button
                        size="sm"
                        variant={changed ? "primary" : "subtle"}
                        onClick={() => void save(row)}
                        disabled={savingKey === id || !changed}
                      >
                        {savingKey === id ? (
                          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        ) : savedKey === id ? (
                          <Check className="size-3.5" aria-hidden="true" />
                        ) : (
                          "Save"
                        )}
                      </Button>
                    </TD>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableWrap>
      )}
    </div>
  );
}
