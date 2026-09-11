import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarDays, Clock, FileText, ScrollText, Target, Users } from "lucide-react";

import { getLeaderboard, getPublicEvent, listProblemsForEvent } from "@/lib/data";
import { PageBody } from "@/components/site/PageHeader";
import { ProblemCard } from "@/components/site/ProblemCard";
import { Leaderboard } from "@/components/site/Leaderboard";
import { partAccent } from "@/components/site/EventCard";
import {
  EmptyState,
  LinkButton,
  Panel,
  SectionHeading,
  StatusBadge,
  cx,
} from "@/components/ui";
import { formatDate, formatDateTime, teamSizeLabel } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getPublicEvent(slug);
  if (!event) return { title: "Event not found" };

  return {
    title: event.name,
    description: event.description,
    openGraph: { title: `${event.name} · TRIALATHON`, description: event.description },
  };
}

const SCORING_LABELS: Record<string, string> = {
  points: "Points based",
  icpc: "ICPC style (solves, then penalty)",
  jury: "Jury evaluation",
};

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getPublicEvent(slug);
  if (!event) notFound();

  const showLeaderboard = event.leaderboard_visible === 1;
  const [problems, leaderboard] = await Promise.all([
    listProblemsForEvent(event.id, true),
    showLeaderboard ? getLeaderboard(event.slug) : Promise.resolve(null),
  ]);
  const accent = partAccent(event.part_number);

  return (
    <>
      <header className="relative border-b border-line overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-40" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={cx(
                "font-mono text-[0.625rem] uppercase tracking-[0.18em] px-2 py-1 rounded-[3px] border",
                accent.text,
                accent.border,
                accent.bg,
              )}
            >
              Part {event.part_number}
            </span>
            <StatusBadge status={event.status} />
            {event.tagline ? (
              <span className="font-mono text-[0.75rem] text-ink-faint">{event.tagline}</span>
            ) : null}
          </div>

          <h1 className="mt-5 text-3xl sm:text-4xl md:text-5xl font-bold tracking-[-0.035em]">
            {event.name}
          </h1>
          <p className="mt-4 max-w-2xl text-ink-dim leading-relaxed">{event.description}</p>

          <div className="mt-7 flex flex-wrap gap-3">
            {event.registrationOpen ? (
              <LinkButton href="/register" size="lg">
                Register for this event
              </LinkButton>
            ) : (
              <span className="inline-flex items-center h-12 px-5 border border-line rounded-[3px] font-mono text-[0.75rem] text-ink-faint">
                Registration closed
              </span>
            )}
            {showLeaderboard ? (
              <LinkButton href={`/leaderboard?scope=${event.slug}`} variant="outline" size="lg">
                Leaderboard
              </LinkButton>
            ) : null}
          </div>
        </div>
      </header>

      <PageBody>
        <div className="grid gap-8 lg:grid-cols-[1fr_20rem] lg:gap-10">
          <div className="min-w-0 space-y-10">
            {event.long_description ? (
              <section>
                <h2 className="text-xl font-bold tracking-tight">About this round</h2>
                <p className="mt-3 text-ink-dim leading-relaxed whitespace-pre-line">
                  {event.long_description}
                </p>
              </section>
            ) : null}

            {event.focusAreas.length > 0 ? (
              <section>
                <h2 className="text-xl font-bold tracking-tight">What it tests</h2>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {event.focusAreas.map((area, index) => (
                    <li
                      key={`${index}-${area}`}
                      className="flex items-center gap-2.5 border border-line rounded-[3px] px-3 py-2.5 text-sm text-ink-dim"
                    >
                      <Target className={cx("size-3.5 shrink-0", accent.text)} aria-hidden="true" />
                      {area}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {event.ruleList.length > 0 ? (
              <section>
                <h2 className="text-xl font-bold tracking-tight">Rules for this round</h2>
                <ul className="mt-4 space-y-2.5">
                  {event.ruleList.map((rule, index) => (
                    <li key={`${index}-${rule}`} className="flex items-start gap-3 text-sm text-ink-dim">
                      <ScrollText
                        className="size-3.5 mt-0.5 shrink-0 text-ink-faint"
                        aria-hidden="true"
                      />
                      {rule}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {event.scoring_info ? (
              <section>
                <h2 className="text-xl font-bold tracking-tight">Scoring</h2>
                <Panel className="mt-4 p-5">
                  <p className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-ink-faint">
                    {SCORING_LABELS[event.scoring_type] ?? event.scoring_type}
                  </p>
                  <p className="mt-2.5 text-sm text-ink-dim leading-relaxed">{event.scoring_info}</p>
                </Panel>
              </section>
            ) : null}

            {event.submission_requirements ? (
              <section>
                <h2 className="text-xl font-bold tracking-tight">Submission requirements</h2>
                <Panel className="mt-4 p-5 flex items-start gap-3">
                  <FileText className="size-4 mt-0.5 shrink-0 text-ink-faint" aria-hidden="true" />
                  <p className="text-sm text-ink-dim leading-relaxed">
                    {event.submission_requirements}
                  </p>
                </Panel>
              </section>
            ) : null}

            <section>
              <SectionHeading
                title="Problem statements"
                description={
                  event.problems_visible === 1
                    ? "Released problems for this round."
                    : "Problems for this round have not been released yet."
                }
              />
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {problems.length === 0 ? (
                  <EmptyState
                    className="sm:col-span-2"
                    title="No problems have been released."
                    description="They appear here the moment organisers publish them."
                  />
                ) : (
                  problems.map((problem) => <ProblemCard key={problem.id} problem={problem} />)
                )}
              </div>
            </section>

            {showLeaderboard && leaderboard ? (
              <section>
                <SectionHeading
                  title="Standings"
                  description="Updates automatically as scores are entered."
                />
                <div className="mt-6">
                  <Leaderboard initial={leaderboard} scopes={[]} scope={event.slug} />
                </div>
              </section>
            ) : null}
          </div>

          {/* ------------------------------------------------------- sidebar -- */}
          <aside className="lg:sticky lg:top-24 lg:self-start space-y-4">
            <Panel className="p-5">
              <h2 className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
                At a glance
              </h2>
              <dl className="mt-4 space-y-3.5 text-sm">
                <div className="flex items-start gap-2.5">
                  <CalendarDays className="size-3.5 mt-0.5 text-ink-faint shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="text-ink-faint text-[0.6875rem] font-mono uppercase tracking-wide">Date</dt>
                    <dd>{formatDate(event.event_date)}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="size-3.5 mt-0.5 text-ink-faint shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="text-ink-faint text-[0.6875rem] font-mono uppercase tracking-wide">Time</dt>
                    <dd>
                      {event.start_time && event.end_time
                        ? `${event.start_time} – ${event.end_time}`
                        : "TBA"}
                      {event.duration ? ` · ${event.duration}` : ""}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Users className="size-3.5 mt-0.5 text-ink-faint shrink-0" aria-hidden="true" />
                  <div>
                    <dt className="text-ink-faint text-[0.6875rem] font-mono uppercase tracking-wide">Team size</dt>
                    <dd>{teamSizeLabel(event.team_size_min, event.team_size_max)}</dd>
                  </div>
                </div>
                {event.format ? (
                  <div>
                    <dt className="text-ink-faint text-[0.6875rem] font-mono uppercase tracking-wide">Format</dt>
                    <dd className="mt-0.5 text-ink-dim">{event.format}</dd>
                  </div>
                ) : null}
                {event.eligibility ? (
                  <div>
                    <dt className="text-ink-faint text-[0.6875rem] font-mono uppercase tracking-wide">Eligibility</dt>
                    <dd className="mt-0.5 text-ink-dim">{event.eligibility}</dd>
                  </div>
                ) : null}
              </dl>
            </Panel>

            <Panel className="p-5">
              <h2 className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
                Important dates
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="text-ink-faint text-[0.6875rem] font-mono uppercase tracking-wide">
                    Registration opens
                  </dt>
                  <dd>{formatDateTime(event.registration_open_at, "Not scheduled")}</dd>
                </div>
                <div>
                  <dt className="text-ink-faint text-[0.6875rem] font-mono uppercase tracking-wide">
                    Registration closes
                  </dt>
                  <dd>{formatDateTime(event.registration_close_at, "Not scheduled")}</dd>
                </div>
                <div>
                  <dt className="text-ink-faint text-[0.6875rem] font-mono uppercase tracking-wide">
                    Event day
                  </dt>
                  <dd>{formatDate(event.event_date)}</dd>
                </div>
              </dl>
            </Panel>
          </aside>
        </div>
      </PageBody>
    </>
  );
}
