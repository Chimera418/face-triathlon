import { listScores, listAllEvents } from "@/lib/data";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ScoreEditor } from "@/components/admin/ScoreEditor";

export const metadata = { title: "Scores" };

export default function AdminScoresPage() {
  const rows = listScores();
  const events = listAllEvents().map((event) => ({ slug: event.slug, name: event.name }));

  return (
    <>
      <AdminPageHeader
        title="Scores"
        description="Enter a score and the public leaderboard recalculates its ranking on the next refresh. Ranks are never typed in by hand."
      />
      <ScoreEditor rows={rows} events={events} />
    </>
  );
}
