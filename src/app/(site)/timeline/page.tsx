import type { Metadata } from "next";

import { listPublicTimeline } from "@/lib/data";
import { PageHeader, PageBody } from "@/components/site/PageHeader";
import { Timeline } from "@/components/site/Timeline";

export const metadata: Metadata = {
  title: "Timeline",
  description: "Every TRIALATHON stage from registration through to the final results.",
};

export default async function TimelinePage() {
  const stages = await listPublicTimeline();

  return (
    <>
      <PageHeader
        eyebrow="Schedule"
        title="Timeline"
        description="Registration, three competition rounds, two shortlisting gates and the final results."
      />
      <PageBody className="max-w-3xl">
        <Timeline stages={stages} />
      </PageBody>
    </>
  );
}
