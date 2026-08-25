"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import { Button, EmptyState, Input, TD, TH, TableWrap } from "@/components/ui";

interface ParticipantRow {
  id: number;
  name: string;
  college: string;
  email: string;
  phone: string;
  is_leader: number;
  team_name: string;
  team_code: string;
  event_name: string;
}

/** Builds a CSV from the rows currently on screen. */
function toCsv(rows: ParticipantRow[]): string {
  const header = ["Name", "College", "Email", "Phone", "Role", "Team", "Team ID", "Event"];
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;

  const lines = rows.map((row) =>
    [
      row.name,
      row.college,
      row.email,
      row.phone,
      row.is_leader === 1 ? "Leader" : "Member",
      row.team_name,
      row.team_code,
      row.event_name,
    ]
      .map((value) => escape(String(value)))
      .join(","),
  );

  return [header.map(escape).join(","), ...lines].join("\n");
}

export function ParticipantTable({ rows }: { rows: ParticipantRow[] }) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((row) =>
      `${row.name} ${row.email} ${row.college} ${row.team_name}`.toLowerCase().includes(needle),
    );
  }, [rows, query]);

  function exportCsv() {
    const blob = new Blob([toCsv(filtered)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `trialathon-participants-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="relative flex-1 min-w-48 max-w-xs">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-ink-faint"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, college…"
            aria-label="Search participants"
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono text-[0.6875rem] text-ink-faint">
            {filtered.length} of {rows.length}
          </span>
          <Button size="sm" variant="outline" onClick={exportCsv} disabled={filtered.length === 0}>
            Export CSV
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={rows.length === 0 ? "No participants yet" : "Nothing matches that search"}
          description={
            rows.length === 0 ? "Participants appear here as teams register." : "Try another term."
          }
        />
      ) : (
        <TableWrap>
          <table className="w-full border-collapse min-w-[52rem]">
            <caption className="sr-only">Registered participants</caption>
            <thead>
              <tr>
                <TH scope="col">Name</TH>
                <TH scope="col">College</TH>
                <TH scope="col">Email</TH>
                <TH scope="col">Phone</TH>
                <TH scope="col">Team</TH>
                <TH scope="col">Event</TH>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-elevated/60 transition-colors">
                  <TD>
                    <span className="font-medium">{row.name}</span>
                    {row.is_leader === 1 ? (
                      <span className="ml-2 font-mono text-[0.5625rem] uppercase tracking-[0.14em] text-accent">
                        Leader
                      </span>
                    ) : null}
                  </TD>
                  <TD className="text-ink-dim">{row.college}</TD>
                  <TD className="text-ink-dim">{row.email}</TD>
                  <TD className="font-mono text-[0.8125rem] text-ink-dim">{row.phone}</TD>
                  <TD>
                    {row.team_name}
                    <span className="block font-mono text-[0.625rem] text-ink-faint">
                      {row.team_code}
                    </span>
                  </TD>
                  <TD className="text-ink-dim text-[0.8125rem]">{row.event_name}</TD>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
    </div>
  );
}
