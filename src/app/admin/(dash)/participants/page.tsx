import { listAllParticipants } from "@/lib/data";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ParticipantTable } from "@/components/admin/ParticipantTable";

export const metadata = { title: "Participants" };

export default async function AdminParticipantsPage() {
  const rows = await listAllParticipants();

  return (
    <>
      <AdminPageHeader
        title="Participants"
        description="Every registered participant. This data is never exposed on the public site."
      />
      <ParticipantTable rows={rows} />
    </>
  );
}
