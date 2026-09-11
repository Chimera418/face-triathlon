import type { Metadata } from "next";
import { Trophy } from "lucide-react";

import { listPublicResults, listPublicShortlists } from "@/lib/data";
import { PageHeader, PageBody } from "@/components/site/PageHeader";
import { EmptyState, Panel, SectionHeading, StatusBadge, TH, TD, TableWrap, cx } from "@/components/ui";
import { formatScore } from "@/lib/format";

export const metadata: Metadata = {
  title: "Results & Shortlists",
  description: "Published TRIALATHON results and the teams shortlisted for each round.",
};

const POSITION_STYLES: Record<number, string> = {
  1: "text-accent",
  2: "text-ink",
  3: "text-part3",
};

export default async function ResultsPage() {
  const [results, shortlists] = await Promise.all([listPublicResults(), listPublicShortlists()]);

  // Group results by event; `event_id === null` is the overall standing.
  const byEvent = new Map<string, typeof results>();
  for (const result of results) {
    const key = result.event_name ?? "Overall TRIALATHON";
    byEvent.set(key, [...(byEvent.get(key) ?? []), result]);
  }

  const shortlistsByEvent = new Map<string, typeof shortlists>();
  for (const entry of shortlists) {
    const key = entry.event_name ?? "Shortlist";
    shortlistsByEvent.set(key, [...(shortlistsByEvent.get(key) ?? []), entry]);
  }

  return (
    <>
      <PageHeader
        eyebrow="Outcomes"
        title="Results & shortlists"
        description="Results and shortlists appear here only once the organisers publish them."
      />

      <PageBody className="space-y-14">
        <section>
          <SectionHeading title="Results" description="Final placings for completed rounds." />

          {byEvent.size === 0 ? (
            <div className="mt-6">
              <EmptyState
                icon={<Trophy className="size-6" />}
                title="No results published yet."
                description="Placings appear here as each round is finalised."
              />
            </div>
          ) : (
            <div className="mt-6 space-y-8">
              {[...byEvent.entries()].map(([eventName, rows]) => (
                <div key={eventName}>
                  <h3 className="font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-ink-faint mb-3">
                    {eventName}
                  </h3>
                  <TableWrap>
                    <table className="w-full border-collapse min-w-[34rem]">
                      <caption className="sr-only">{eventName} results</caption>
                      <thead>
                        <tr>
                          <TH scope="col" className="w-20">Position</TH>
                          <TH scope="col">Team</TH>
                          <TH scope="col">Award</TH>
                          <TH scope="col" className="text-right">Score</TH>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => (
                          <tr key={row.id} className="hover:bg-elevated/60 transition-colors">
                            <TD>
                              <span
                                className={cx(
                                  "font-mono font-semibold tabular-nums",
                                  POSITION_STYLES[row.position] ?? "text-ink-dim",
                                )}
                              >
                                {String(row.position).padStart(2, "0")}
                              </span>
                            </TD>
                            <TD>
                              <span className="font-medium">{row.team_name}</span>
                              <span className="ml-2 font-mono text-[0.625rem] text-ink-faint">
                                {row.team_code}
                              </span>
                            </TD>
                            <TD className="text-ink-dim">
                              {row.award || "—"}
                              {row.description ? (
                                <span className="block text-[0.75rem] text-ink-faint">
                                  {row.description}
                                </span>
                              ) : null}
                            </TD>
                            <TD className="text-right font-mono tabular-nums">
                              {formatScore(row.score)}
                            </TD>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableWrap>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <SectionHeading
            title="Shortlists"
            description="Teams carried forward to the next round."
          />

          {shortlistsByEvent.size === 0 ? (
            <div className="mt-6">
              <EmptyState
                title="No shortlists published yet."
                description="Shortlists stay private until organisers release them."
              />
            </div>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {[...shortlistsByEvent.entries()].map(([eventName, rows]) => (
                <Panel key={eventName} className="p-5">
                  <h3 className="font-mono text-[0.6875rem] uppercase tracking-[0.16em] text-ink-faint">
                    {eventName}
                  </h3>
                  <ol className="mt-4 space-y-2">
                    {rows.map((row) => (
                      <li
                        key={row.id}
                        className="flex items-center gap-3 border border-line rounded-[3px] px-3 py-2.5"
                      >
                        <span className="font-mono text-sm tabular-nums text-ink-faint w-6">
                          {row.rank ? String(row.rank).padStart(2, "0") : "—"}
                        </span>
                        <span className="flex-1 min-w-0 truncate font-medium text-sm">
                          {row.team_name}
                        </span>
                        <StatusBadge status={row.status} />
                      </li>
                    ))}
                  </ol>
                </Panel>
              ))}
            </div>
          )}
        </section>
      </PageBody>
    </>
  );
}
