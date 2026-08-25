import "server-only";

import { listAllEvents, listTeams } from "@/lib/data";
import type { SelectContext } from "@/components/admin/types";
import { getResource } from "./resources";

/** Option lists for the relation selects in the admin forms. */
export function getSelectContext(): SelectContext {
  return {
    events: listAllEvents().map((event) => ({
      value: String(event.id),
      label: `Part ${event.part_number} — ${event.name}`,
    })),
    teams: listTeams().map((team) => ({
      value: String(team.id),
      label: `${team.team_name} · ${team.team_code}`,
    })),
  };
}

/** Rows for one registered resource, including unpublished records. */
export function listResourceRows(resource: string): Record<string, unknown>[] {
  const def = getResource(resource);
  if (!def) return [];
  return def.list() as Record<string, unknown>[];
}
