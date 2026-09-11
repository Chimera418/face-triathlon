import type { Metadata } from "next";

import { listPublicEvents } from "@/lib/data";
import { PageHeader, PageBody } from "@/components/site/PageHeader";
import { EventCard } from "@/components/site/EventCard";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = {
  title: "Events",
  description:
    "The three parts of TRIALATHON: the Coding Competition, the Cybersecurity Hackathon and Let's Build Something.",
};

export default async function EventsPage() {
  const events = await listPublicEvents();

  return (
    <>
      <PageHeader
        eyebrow="The three parts"
        title="Events"
        description="One competition, three stages. Each has its own schedule, team size, format and scoring model."
      />

      <PageBody>
        {events.length === 0 ? (
          <EmptyState
            title="No events published yet"
            description="Event details appear here once the organisers publish them."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </PageBody>
    </>
  );
}
