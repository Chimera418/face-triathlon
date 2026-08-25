import { getTeamTableData } from "@/lib/admin/teams";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { TeamTable } from "@/components/admin/TeamTable";

export const metadata = { title: "Registrations" };

export default function AdminRegistrationsPage() {
  const { teams, participants, events } = getTeamTableData();

  return (
    <>
      <AdminPageHeader
        title="Registrations"
        description="Every submitted registration with its ID, team ID and members. Expand a row to see contact details."
      />
      <TeamTable teams={teams} participants={participants} events={events} />
    </>
  );
}
