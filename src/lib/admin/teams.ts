import "server-only";

import { listTeams, listParticipants, listAllEvents } from "@/lib/data";
import type { ParticipantRow } from "@/lib/types";

/** Shared loader for the registrations and teams screens. */
export async function getTeamTableData() {
  const [teams, events] = await Promise.all([listTeams(), listAllEvents()]);

  const participantLists = await Promise.all(teams.map((team) => listParticipants(team.id)));

  const participants: Record<string, ParticipantRow[]> = {};
  teams.forEach((team, index) => {
    participants[String(team.id)] = participantLists[index]!;
  });

  return {
    teams,
    participants,
    events: events.map((event) => ({ slug: event.slug, name: event.name })),
  };
}
