import Link from "next/link";
import { ArrowRight, Braces, Hammer, Megaphone, ShieldAlert } from "lucide-react";

import { getSiteConfig } from "@/lib/config";
import {
  getLeaderboard,
  getNextMilestone,
  listLeaderboardScopes,
  listPublicAnnouncements,
  listPublicEvents,
  listPublicFaqs,
  listPublicPrizes,
  listPublicProblems,
  listPublicTimeline,
} from "@/lib/data";
import { LinkButton, SectionHeading, EmptyState, Panel } from "@/components/ui";
import { Hero } from "@/components/site/Hero";
import { EventCard } from "@/components/site/EventCard";
import { ProblemCard } from "@/components/site/ProblemCard";
import { AnnouncementCard } from "@/components/site/AnnouncementCard";
import { PrizeCard } from "@/components/site/PrizeCard";
import { Timeline } from "@/components/site/Timeline";
import { FAQAccordion } from "@/components/site/FAQAccordion";
import { Leaderboard } from "@/components/site/Leaderboard";
import { ContactPanel } from "@/components/site/ContactPanel";

/** Shared section shell so vertical rhythm stays consistent down the page. */
function Section({
  id,
  children,
  className,
}: {
  id?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20 ${className ?? ""}`}>
      {children}
    </section>
  );
}

const PART_ICONS = [Braces, ShieldAlert, Hammer];

export default async function HomePage() {
  const [
    config,
    events,
    allProblems,
    announcements,
    timeline,
    allPrizes,
    allFaqs,
    scopes,
    nextMilestone,
  ] = await Promise.all([
    getSiteConfig(),
    listPublicEvents(),
    listPublicProblems(),
    listPublicAnnouncements(3),
    listPublicTimeline(),
    listPublicPrizes(),
    listPublicFaqs(),
    listLeaderboardScopes(),
    getNextMilestone(),
  ]);

  const problems = allProblems.slice(0, 3);
  const prizes = allPrizes.slice(0, 4);
  const faqs = allFaqs.slice(0, 6);

  // Preview the first event's board, falling back to overall standings.
  const previewScope = scopes[0]?.slug ?? "overall";
  const leaderboard = await getLeaderboard(previewScope);

  const totalProblems = allProblems.length;
  const totalTeams = events.length > 0 ? leaderboard.entries.length : 0;

  return (
    <>
      <Hero
        config={config}
        nextMilestone={nextMilestone}
        stats={{ parts: events.length, teams: totalTeams, problems: totalProblems }}
      />

      {/* ------------------------------------------------------------ about -- */}
      <Section id="about">
        <SectionHeading
          eyebrow="About"
          title="One competition. Three very different tests."
          description={`${config.siteName} is a progression, not three separate events. Every team starts at Part 1, and only the strongest carry forward. Each stage asks for something the previous one did not.`}
        />

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {events.map((event, index) => {
            const Icon = PART_ICONS[index] ?? Braces;
            const tone = ["text-part1", "text-part2", "text-part3"][index] ?? "text-part1";

            return (
              <Panel key={event.id} className="p-5 sm:p-6">
                <Icon className={`size-5 ${tone}`} aria-hidden="true" />
                <p className="mt-4 font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
                  Part {event.part_number}
                </p>
                <h3 className="mt-1.5 text-lg font-bold tracking-tight">{event.name}</h3>
                <p className="mt-2 text-sm text-ink-dim leading-relaxed">{event.description}</p>

                {event.focusAreas.length > 0 ? (
                  <ul className="mt-4 space-y-1.5">
                    {event.focusAreas.map((area, areaIndex) => (
                      <li key={`${areaIndex}-${area}`} className="flex items-start gap-2 text-[0.8125rem] text-ink-dim">
                        <span className={`mt-1.5 size-1 shrink-0 rounded-full ${tone.replace("text-", "bg-")}`} aria-hidden="true" />
                        {area}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </Panel>
            );
          })}
        </div>

        {/* The progression, stated explicitly. */}
        <Panel className="mt-4 p-5 sm:p-6">
          <p className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
            How you progress
          </p>
          <ol className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2.5 font-mono text-[0.75rem]">
            {[
              "Registration",
              "Part 1 — Coding",
              "Shortlisting",
              "Part 2 — Cybersecurity",
              "Shortlisting",
              "Part 3 — Build",
              "Final Results",
              // "Shortlisting" appears twice, so the index is the stable key here.
            ].map((step, index, list) => (
              <li key={`${index}-${step}`} className="flex items-center gap-2">
                <span
                  className={
                    step.startsWith("Part")
                      ? "text-ink border border-line-strong px-2 py-1 rounded-[3px]"
                      : "text-ink-dim border border-line px-2 py-1 rounded-[3px]"
                  }
                >
                  {step}
                </span>
                {index < list.length - 1 ? (
                  <ArrowRight className="size-3 text-ink-faint" aria-hidden="true" />
                ) : null}
              </li>
            ))}
          </ol>
        </Panel>
      </Section>

      {/* ----------------------------------------------------------- events -- */}
      <Section id="events" className="border-t border-line">
        <SectionHeading
          eyebrow="The three parts"
          title="Events"
          description="Each part runs on its own schedule, team size and scoring model."
          action={
            <LinkButton href="/events" variant="outline" size="sm">
              All events
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </LinkButton>
          }
        />

        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {events.length === 0 ? (
            <EmptyState
              className="md:col-span-2 lg:col-span-3"
              title="No events published yet"
              description="Event details appear here once the organisers publish them."
            />
          ) : (
            events.map((event) => <EventCard key={event.id} event={event} />)
          )}
        </div>
      </Section>

      {/* --------------------------------------------------------- problems -- */}
      <Section id="problems" className="border-t border-line">
        <SectionHeading
          eyebrow="Problem statements"
          title="Released problems"
          description="Problems unlock in stages. Unreleased statements stay hidden until the organisers publish them."
          action={
            <LinkButton href="/problems" variant="outline" size="sm">
              All problems
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </LinkButton>
          }
        />

        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {problems.length === 0 ? (
            <EmptyState
              className="md:col-span-2 lg:col-span-3"
              title="No problems have been released."
              description="Check back when the next round opens."
            />
          ) : (
            problems.map((problem) => <ProblemCard key={problem.id} problem={problem} />)
          )}
        </div>
      </Section>

      {/* ------------------------------------------------------ leaderboard -- */}
      <Section id="leaderboard" className="border-t border-line">
        <SectionHeading
          eyebrow="Live standings"
          title={leaderboard.eventName}
          description="Ranks are recalculated from the scores organisers enter — this table updates itself while you watch."
          action={
            <LinkButton href="/leaderboard" variant="outline" size="sm">
              Full leaderboard
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </LinkButton>
          }
        />

        <div className="mt-10">
          <Leaderboard initial={leaderboard} scopes={scopes} scope={previewScope} compact />
        </div>
      </Section>

      {/* ---------------------------------------------------------- timeline -- */}
      <Section id="timeline" className="border-t border-line">
        <SectionHeading
          eyebrow="Schedule"
          title="Timeline"
          description="From registration through to the final results."
          action={
            <LinkButton href="/timeline" variant="outline" size="sm">
              Full timeline
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </LinkButton>
          }
        />
        <div className="mt-10 max-w-3xl">
          <Timeline stages={timeline.slice(0, 4)} />
        </div>
      </Section>

      {/* ----------------------------------------------------- announcements -- */}
      <Section id="announcements" className="border-t border-line">
        <SectionHeading
          eyebrow="Updates"
          title="Latest announcements"
          description="Schedule changes, releases and results are posted here first."
          action={
            <LinkButton href="/announcements" variant="outline" size="sm">
              All announcements
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </LinkButton>
          }
        />

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {announcements.length === 0 ? (
            <EmptyState
              className="md:col-span-3"
              icon={<Megaphone className="size-6" />}
              title="No announcements yet."
              description="Updates will appear here as the competition progresses."
            />
          ) : (
            announcements.map((announcement) => (
              <AnnouncementCard key={announcement.id} announcement={announcement} compact />
            ))
          )}
        </div>
      </Section>

      {/* ------------------------------------------------------------ prizes -- */}
      <Section id="prizes" className="border-t border-line">
        <SectionHeading
          eyebrow="Recognition"
          title="Prizes & awards"
          description="Part winners, special awards and certificates across all three stages."
          action={
            <LinkButton href="/prizes" variant="outline" size="sm">
              All prizes
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </LinkButton>
          }
        />

        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {prizes.length === 0 ? (
            <EmptyState className="md:col-span-2 lg:col-span-3" title="Prize details are being finalised." />
          ) : (
            prizes.map((prize) => <PrizeCard key={prize.id} prize={prize} />)
          )}
        </div>
      </Section>

      {/* --------------------------------------------------------------- faq -- */}
      <Section id="faq" className="border-t border-line">
        <SectionHeading
          eyebrow="Questions"
          title="Frequently asked"
          action={
            <LinkButton href="/faq" variant="outline" size="sm">
              All questions
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </LinkButton>
          }
        />
        <div className="mt-10 max-w-3xl">
          <FAQAccordion faqs={faqs} />
        </div>
      </Section>

      {/* ----------------------------------------------------------- contact -- */}
      <Section id="contact" className="border-t border-line">
        <SectionHeading eyebrow="Get in touch" title="Contact" />
        <div className="mt-10">
          <ContactPanel config={config} />
        </div>
      </Section>

      {/* --------------------------------------------------------------- cta -- */}
      <section className="border-t border-line relative overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-40" aria-hidden="true" />
        <div className="relative mx-auto max-w-3xl px-4 sm:px-6 py-20 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Three stages are waiting.
          </h2>
          <p className="mt-3 text-ink-dim">
            Register your team, then track every score on the live leaderboard.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <LinkButton href="/register" size="lg">
              Register Now
              <ArrowRight className="size-4" aria-hidden="true" />
            </LinkButton>
            <Link
              href="/rules"
              className="inline-flex items-center h-12 px-6 text-sm text-ink-dim hover:text-accent transition-colors"
            >
              Read the rules first
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
