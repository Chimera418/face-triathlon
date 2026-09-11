import type { Metadata } from "next";

import { getLeaderboard, listLeaderboardScopes } from "@/lib/data";
import { PageHeader, PageBody } from "@/components/site/PageHeader";
import { Leaderboard } from "@/components/site/Leaderboard";
import { Chip } from "@/components/ui";

export const metadata: Metadata = {
  title: "Live Leaderboard",
  description:
    "Live TRIALATHON standings across the coding, cybersecurity and build rounds, plus overall placings.",
};

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const requested = typeof params.scope === "string" ? params.scope : "overall";

  const scopes = await listLeaderboardScopes();
  const valid = requested === "overall" || scopes.some((scope) => scope.slug === requested);
  const scope = valid ? requested : "overall";

  const leaderboard = await getLeaderboard(scope);

  return (
    <>
      <PageHeader
        eyebrow="Live standings"
        title="Leaderboard"
        description="Ranks are derived from the scores organisers enter, so the table reorders itself the moment a score changes. It refreshes automatically while this page is open."
      >
        <div className="flex flex-wrap gap-2">
          <Chip>
            <span className="size-1.5 rounded-full bg-accent animate-pulse-dot" aria-hidden="true" />
            Auto-refreshing every 10s
          </Chip>
          <Chip>{leaderboard.entries.length} teams ranked</Chip>
        </div>
      </PageHeader>

      <PageBody>
        <Leaderboard initial={leaderboard} scopes={scopes} scope={scope} />
      </PageBody>
    </>
  );
}
