import Link from "next/link";

import { getLeaderboard, listLeaderboardScopes } from "@/lib/data";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Leaderboard } from "@/components/site/Leaderboard";
import { LinkButton, Panel, cx } from "@/components/ui";

export const metadata = { title: "Leaderboard" };

export default async function AdminLeaderboardPage({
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
      <AdminPageHeader
        title="Leaderboard"
        description="The same ranking the public sees, computed from score rows. To change a position, change the score."
        action={
          <LinkButton href="/admin/scores" size="sm" variant="outline">
            Edit scores
          </LinkButton>
        }
      />

      <div className="flex flex-wrap gap-1.5 mb-5">
        {[{ slug: "overall", name: "Overall" }, ...scopes].map((item) => (
          <Link
            key={item.slug}
            href={`/admin/leaderboard?scope=${item.slug}`}
            className={cx(
              "px-3 py-2 rounded-[3px] text-[0.8125rem] border transition-colors",
              item.slug === scope
                ? "border-accent/45 bg-accent/10 text-accent"
                : "border-line text-ink-dim hover:text-ink hover:border-line-strong",
            )}
          >
            {item.name}
          </Link>
        ))}
      </div>

      <Panel className="p-4 mb-5">
        <p className="text-[0.8125rem] text-ink-dim">
          Showing <span className="text-ink">{leaderboard.eventName}</span> ·{" "}
          {leaderboard.entries.length} teams · scoring model{" "}
          <span className="font-mono text-ink">{leaderboard.scoringType}</span>. An event with its
          leaderboard switched off does not appear here or publicly.
        </p>
      </Panel>

      <Leaderboard initial={leaderboard} scopes={[]} scope={scope} />
    </>
  );
}
