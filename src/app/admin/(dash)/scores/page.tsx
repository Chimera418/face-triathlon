import { listScores, listAllEvents } from "@/lib/data";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { ScoreEditor } from "@/components/admin/ScoreEditor";

export const metadata = { title: "Scores" };

export default async function AdminScoresPage() {
  const [rows, allEvents] = await Promise.all([listScores(), listAllEvents()]);
  const events = allEvents.map((event) => ({ slug: event.slug, name: event.name }));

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
