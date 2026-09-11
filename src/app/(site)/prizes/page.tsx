import type { Metadata } from "next";

import { listPublicPrizes } from "@/lib/data";
import { PageHeader, PageBody } from "@/components/site/PageHeader";
import { PrizeCard } from "@/components/site/PrizeCard";
import { EmptyState, SectionHeading } from "@/components/ui";

export const metadata: Metadata = {
  title: "Prizes",
  description: "Overall champion, part winners, special awards and certificates for TRIALATHON.",
};

const GROUPS = [
  { key: "overall", title: "Overall champion", blurb: "Combined performance across all three parts." },
  { key: "part", title: "Part winners", blurb: "One winner for each stage of the competition." },
  { key: "special", title: "Special awards", blurb: "Recognising standout work beyond the leaderboard." },
  { key: "certificate", title: "Certificates", blurb: "Recognition for everyone who competes." },
] as const;

export default async function PrizesPage() {
  const prizes = await listPublicPrizes();

  return (
    <>
      <PageHeader
        eyebrow="Recognition"
        title="Prizes & awards"
        description="Prize details are managed by the organisers and updated here as they are confirmed."
      />

      <PageBody>
        {prizes.length === 0 ? (
          <EmptyState
            title="Prize details are being finalised."
            description="They will be published here once confirmed."
          />
        ) : (
          <div className="space-y-14">
            {GROUPS.map((group) => {
              const items = prizes.filter((prize) => prize.category === group.key);
              if (items.length === 0) return null;

              return (
                <section key={group.key}>
                  <SectionHeading title={group.title} description={group.blurb} />
                  <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {items.map((prize) => (
                      <PrizeCard key={prize.id} prize={prize} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </PageBody>
    </>
  );
}
