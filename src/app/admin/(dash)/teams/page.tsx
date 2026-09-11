import { getTeamTableData } from "@/lib/admin/teams";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { TeamTable } from "@/components/admin/TeamTable";

export const metadata = { title: "Teams" };

export default async function AdminTeamsPage() {
  const { teams, participants, events } = await getTeamTableData();

  return (
    <>
      <AdminPageHeader
        title="Teams"
        description="Change a team's status to move it through the competition. Shortlisted and disqualified states affect what the public leaderboard shows."
      />
      <TeamTable teams={teams} participants={participants} events={events} />
    </>
  );
}
