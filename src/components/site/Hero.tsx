import { ArrowRight, BarChart3, CalendarDays, MapPin } from "lucide-react";

import { LinkButton, Chip } from "@/components/ui";
import { formatDateRange } from "@/lib/format";
import { Countdown } from "./Countdown";
import type { SiteConfig } from "@/lib/config";

export function Hero({
  config,
  nextMilestone,
  stats,
}: {
  config: SiteConfig;
  nextMilestone: { title: string; startsAt: string } | null;
  stats: { parts: number; teams: number; problems: number };
}) {
  return (
    <section className="relative overflow-hidden border-b border-line">
      {/* Technical grid + a single soft glow: atmosphere without a gradient wash. */}
      <div className="absolute inset-0 grid-bg opacity-[0.55]" aria-hidden="true" />
      <div
        className="absolute -top-40 left-1/2 -translate-x-1/2 size-[42rem] rounded-full blur-[120px] opacity-[0.13] bg-accent"
        aria-hidden="true"
      />
      <div className="absolute inset-0 scanline opacity-40" aria-hidden="true" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16 items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2 animate-rise" style={{ animationDelay: "0ms" }}>
              <Chip className="border-accent/30 text-accent bg-accent/5">
                <span className="size-1.5 rounded-full bg-accent animate-pulse-dot" aria-hidden="true" />
                {config.organizer}
              </Chip>
              <Chip>{config.mode}</Chip>
            </div>

            <h1
              className="mt-6 font-display font-bold tracking-[-0.045em] leading-[0.92] animate-rise text-[clamp(2.75rem,9vw,6.5rem)]"
              style={{ animationDelay: "60ms" }}
            >
              {config.siteName}
            </h1>

            {/* The three stages, stated as the brand promise. */}
            <p
              className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-xl sm:text-2xl font-semibold tracking-tight animate-rise"
              style={{ animationDelay: "120ms" }}
            >
              <span className="text-part1">Solve.</span>
              <span className="text-part2">Break.</span>
              <span className="text-part3">Build.</span>
              <span className="text-ink-faint font-normal text-base sm:text-lg">
                {config.tagline}
              </span>
            </p>

            <p
              className="mt-5 max-w-xl text-ink-dim leading-relaxed animate-rise"
              style={{ animationDelay: "180ms" }}
            >
              {config.description}
            </p>

            <dl
              className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm animate-rise"
              style={{ animationDelay: "240ms" }}
            >
              <div className="flex items-center gap-2 text-ink-dim">
                <CalendarDays className="size-4 text-ink-faint" aria-hidden="true" />
                <dt className="sr-only">Event dates</dt>
                <dd>{formatDateRange(config.eventStartDate, config.eventEndDate)}</dd>
              </div>
              {config.venue ? (
                <div className="flex items-center gap-2 text-ink-dim">
                  <MapPin className="size-4 text-ink-faint" aria-hidden="true" />
                  <dt className="sr-only">Venue</dt>
                  <dd>{config.venue}</dd>
                </div>
              ) : null}
            </dl>

            <div
              className="mt-8 flex flex-wrap gap-3 animate-rise"
              style={{ animationDelay: "300ms" }}
            >
              <LinkButton href="/register" size="lg">
                Register Now
                <ArrowRight className="size-4" aria-hidden="true" />
              </LinkButton>
              <LinkButton href="/leaderboard" size="lg" variant="outline">
                <BarChart3 className="size-4" aria-hidden="true" />
                Live Leaderboard
              </LinkButton>
            </div>
          </div>

          <div className="animate-rise lg:justify-self-end w-full" style={{ animationDelay: "360ms" }}>
            {nextMilestone ? (
              <Countdown targetIso={nextMilestone.startsAt} label={nextMilestone.title} />
            ) : (
              <div className="border border-line bg-panel/70 backdrop-blur-sm rounded-[4px] p-5">
                <p className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
                  Schedule
                </p>
                <p className="mt-2 text-sm text-ink-dim">
                  All stages are underway or complete. Follow the timeline for what happens next.
                </p>
              </div>
            )}

            <dl className="mt-4 grid grid-cols-3 gap-2">
              {[
                { label: "Stages", value: stats.parts },
                { label: "Teams", value: stats.teams },
                { label: "Problems", value: stats.problems },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="border border-line bg-panel/70 backdrop-blur-sm rounded-[4px] px-3 py-4 text-center"
                >
                  <dd className="font-mono text-2xl font-semibold tabular-nums text-ink">
                    {stat.value}
                  </dd>
                  <dt className="mt-1 font-mono text-[0.5625rem] uppercase tracking-[0.14em] text-ink-faint">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
