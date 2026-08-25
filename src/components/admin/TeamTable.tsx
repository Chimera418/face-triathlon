"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2, Search, Trash2 } from "lucide-react";

import {
  Button,
  EmptyState,
  Input,
  Select,
  TD,
  TH,
  TableWrap,
  cx,
} from "@/components/ui";
import { ConfirmDialog } from "@/components/Modal";
import { formatDate } from "@/lib/format";

interface Participant {
  id: number;
  name: string;
  college: string;
  email: string;
  phone: string;
  is_leader: number;
}

interface Team {
  id: number;
  team_name: string;
  registration_id: string;
  team_code: string;
  status: string;
  created_at: string;
  event_name: string;
  event_slug: string;
  member_count: number;
  score: number | null;
}

const STATUSES = [
  "registered",
  "confirmed",
  "shortlisted",
  "eliminated",
  "withdrawn",
  "disqualified",
];

/**
 * Registration and team management.
 *
 * Rows expand to show member contact details, and status changes go straight to
 * `/api/admin/teams/[id]`. Nothing here is reachable without an admin session.
 */
export function TeamTable({
  teams,
  participants,
  events,
}: {
  teams: Team[];
  participants: Record<string, Participant[]>;
  events: Array<{ slug: string; name: string }>;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [eventFilter, setEventFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [updating, setUpdating] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<Team | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return teams.filter((team) => {
      if (eventFilter && team.event_slug !== eventFilter) return false;
      if (statusFilter && team.status !== statusFilter) return false;
      if (!needle) return true;
      return `${team.team_name} ${team.registration_id} ${team.team_code}`
        .toLowerCase()
        .includes(needle);
    });
  }, [teams, query, eventFilter, statusFilter]);

  async function changeStatus(team: Team, status: string) {
    setUpdating(team.id);
    try {
      const response = await fetch(`/api/admin/teams/${team.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (response.ok) router.refresh();
    } finally {
      setUpdating(null);
    }
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/teams/${deleting.id}`, { method: "DELETE" });
      if (response.ok) {
        setDeleting(null);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  function exportCsv() {
    const escape = (value: string) => `"${String(value).replace(/"/g, '""')}"`;
    const header = ["Registration ID", "Team ID", "Team", "Event", "Status", "Members", "Score", "Registered"];

    const lines = filtered.map((team) =>
      [
        team.registration_id,
        team.team_code,
        team.team_name,
        team.event_name,
        team.status,
        team.member_count,
        team.score ?? 0,
        team.created_at,
      ]
        .map((value) => escape(String(value)))
        .join(","),
    );

    const blob = new Blob([[header.map(escape).join(","), ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `trialathon-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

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
            placeholder="Search team or registration ID…"
            aria-label="Search teams"
            className="pl-9"
          />
        </div>

        <Select
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
          aria-label="Filter by event"
          className="max-w-52"
        >
          <option value="">All events</option>
          {events.map((event) => (
            <option key={event.slug} value={event.slug}>
              {event.name}
            </option>
          ))}
        </Select>

        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="max-w-44"
        >
          <option value="">All statuses</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </Select>

        <div className="ml-auto flex items-center gap-3">
          <span className="font-mono text-[0.6875rem] text-ink-faint">
            {filtered.length} of {teams.length}
          </span>
          <Button size="sm" variant="outline" onClick={exportCsv} disabled={filtered.length === 0}>
            Export CSV
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title={teams.length === 0 ? "No registrations yet" : "Nothing matches those filters"}
          description={
            teams.length === 0
              ? "Teams appear here as soon as they register on the public site."
              : "Try clearing a filter."
          }
        />
      ) : (
        <TableWrap>
          <table className="w-full border-collapse min-w-[56rem]">
            <caption className="sr-only">Registered teams</caption>
            <thead>
              <tr>
                <TH scope="col" className="w-8" />
                <TH scope="col">Registration ID</TH>
                <TH scope="col">Team</TH>
                <TH scope="col">Event</TH>
                <TH scope="col" className="text-center">Members</TH>
                <TH scope="col" className="text-right">Score</TH>
                <TH scope="col">Registered</TH>
                <TH scope="col">Status</TH>
                <TH scope="col" className="text-right">Actions</TH>
              </tr>
            </thead>
            <tbody>
              {filtered.map((team) => {
                const members = participants[String(team.id)] ?? [];
                const isOpen = expanded === team.id;

                return [
                  <tr key={team.id} className="hover:bg-elevated/60 transition-colors">
                    <TD>
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : team.id)}
                        aria-expanded={isOpen}
                        aria-label={`${isOpen ? "Hide" : "Show"} members of ${team.team_name}`}
                        className="inline-flex size-6 items-center justify-center rounded-[3px] text-ink-faint hover:text-ink hover:bg-elevated transition-colors"
                      >
                        <ChevronDown
                          className={cx("size-3.5 transition-transform", isOpen && "rotate-180")}
                          aria-hidden="true"
                        />
                      </button>
                    </TD>
                    <TD className="font-mono text-[0.8125rem] text-accent">
                      {team.registration_id}
                    </TD>
                    <TD>
                      <span className="font-medium">{team.team_name}</span>
                      <span className="block font-mono text-[0.625rem] text-ink-faint">
                        {team.team_code}
                      </span>
                    </TD>
                    <TD className="text-ink-dim text-[0.8125rem]">{team.event_name}</TD>
                    <TD className="text-center font-mono tabular-nums">{team.member_count}</TD>
                    <TD className="text-right font-mono tabular-nums">{team.score ?? 0}</TD>
                    <TD className="text-ink-dim text-[0.8125rem]">{formatDate(team.created_at)}</TD>
                    <TD>
                      <div className="flex items-center gap-2">
                        <Select
                          value={team.status}
                          onChange={(e) => void changeStatus(team, e.target.value)}
                          disabled={updating === team.id}
                          aria-label={`Status for ${team.team_name}`}
                          className="h-8 text-[0.75rem] w-36"
                        >
                          {STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </Select>
                        {updating === team.id ? (
                          <Loader2 className="size-3.5 animate-spin text-ink-faint" aria-hidden="true" />
                        ) : null}
                      </div>
                    </TD>
                    <TD className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleting(team)}
                        aria-label={`Delete ${team.team_name}`}
                        className="hover:text-danger"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </TD>
                  </tr>,

                  isOpen ? (
                    <tr key={`${team.id}-members`} className="bg-surface">
                      <TD colSpan={9} className="px-4 py-4">
                        <p className="font-mono text-[0.5625rem] uppercase tracking-[0.16em] text-ink-faint mb-3">
                          Members · {team.team_name}
                        </p>
                        {members.length === 0 ? (
                          <p className="text-sm text-ink-dim">No members recorded.</p>
                        ) : (
                          <ul className="grid gap-2 sm:grid-cols-2">
                            {members.map((member) => (
                              <li
                                key={member.id}
                                className="border border-line rounded-[3px] px-3 py-2.5"
                              >
                                <p className="text-sm font-medium">
                                  {member.name}
                                  {member.is_leader === 1 ? (
                                    <span className="ml-2 font-mono text-[0.5625rem] uppercase tracking-[0.14em] text-accent">
                                      Leader
                                    </span>
                                  ) : null}
                                </p>
                                <p className="text-[0.75rem] text-ink-dim">{member.college}</p>
                                <p className="text-[0.75rem] text-ink-dim break-all">
                                  {member.email} · {member.phone}
                                </p>
                              </li>
                            ))}
                          </ul>
                        )}
                      </TD>
                    </tr>
                  ) : null,
                ];
              })}
            </tbody>
          </table>
        </TableWrap>
      )}

      <ConfirmDialog
        open={deleting !== null}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void remove()}
        busy={busy}
        title="Delete this team?"
        message={`This permanently removes ${deleting?.team_name ?? "the team"}, its members and its scores. This cannot be undone.`}
      />
    </div>
  );
}
