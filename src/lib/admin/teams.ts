import "server-only";

import { listTeams, listParticipants, listAllEvents } from "@/lib/data";

/** Shared loader for the registrations and teams screens. */
export function getTeamTableData() {
  const teams = listTeams();

  const participants: Record<string, ReturnType<typeof listParticipants>> = {};
  for (const team of teams) {
    participants[String(team.id)] = listParticipants(team.id);
  }

  return {
    teams,
    participants,
    events: listAllEvents().map((event) => ({ slug: event.slug, name: event.name })),
  };
}
