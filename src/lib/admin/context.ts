import "server-only";

import { listAllEvents, listTeams } from "@/lib/data";
import type { SelectContext } from "@/components/admin/types";
import { getResource } from "./resources";

/** Option lists for the relation selects in the admin forms. */
export async function getSelectContext(): Promise<SelectContext> {
  const [events, teams] = await Promise.all([listAllEvents(), listTeams()]);

  return {
    events: events.map((event) => ({
      value: String(event.id),
      label: `Part ${event.part_number} — ${event.name}`,
    })),
    teams: teams.map((team) => ({
      value: String(team.id),
      label: `${team.team_name} · ${team.team_code}`,
    })),
  };
}

/** Rows for one registered resource, including unpublished records. */
export async function listResourceRows(resource: string): Promise<Record<string, unknown>[]> {
  const def = getResource(resource);
  if (!def) return [];
  return (await def.list()) as Record<string, unknown>[];
}
