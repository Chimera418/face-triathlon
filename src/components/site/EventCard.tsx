import Link from "next/link";
import { ArrowRight, CalendarDays, Clock, Users } from "lucide-react";

import { StatusBadge, cx } from "@/components/ui";
import { formatDate, teamSizeLabel } from "@/lib/format";
import type { EventDto } from "@/lib/types";

/** Per-part accent so the three stages stay visually distinct everywhere. */
export const PART_ACCENT: Record<number, { text: string; border: string; bg: string; rule: string }> = {
  1: { text: "text-part1", border: "border-part1/40", bg: "bg-part1/8", rule: "bg-part1" },
  2: { text: "text-part2", border: "border-part2/40", bg: "bg-part2/8", rule: "bg-part2" },
  3: { text: "text-part3", border: "border-part3/40", bg: "bg-part3/8", rule: "bg-part3" },
};

export function partAccent(part: number) {
  return PART_ACCENT[part] ?? PART_ACCENT[1]!;
}

export function EventCard({ event }: { event: EventDto }) {
  const accent = partAccent(event.part_number);

  return (
    <article
      className={cx(
        "group relative flex flex-col border border-line bg-panel rounded-[4px] overflow-hidden",
        "transition-all duration-300 hover:border-line-strong hover:-translate-y-0.5",
      )}
    >
      {/* Top rule carries the part colour. */}
      <span aria-hidden="true" className={cx("h-px w-full", accent.rule, "opacity-60")} />

      <div className="p-5 sm:p-6 flex flex-col flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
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
            {event.tagline ? (
              <span className="font-mono text-[0.6875rem] text-ink-faint">{event.tagline}</span>
            ) : null}
          </div>
          <StatusBadge status={event.status} />
        </div>

        <h3 className="mt-4 text-xl font-bold tracking-tight">
          <Link href={`/events/${event.slug}`} className="after:absolute after:inset-0">
            {event.name}
          </Link>
        </h3>

        <p className="mt-2.5 text-sm text-ink-dim leading-relaxed line-clamp-3">
          {event.description}
        </p>

        <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-[0.8125rem]">
          <div className="flex items-center gap-2 text-ink-dim">
            <CalendarDays className="size-3.5 shrink-0 text-ink-faint" aria-hidden="true" />
            <dt className="sr-only">Date</dt>
            <dd>{formatDate(event.event_date)}</dd>
          </div>
          <div className="flex items-center gap-2 text-ink-dim">
            <Clock className="size-3.5 shrink-0 text-ink-faint" aria-hidden="true" />
            <dt className="sr-only">Duration</dt>
            <dd>{event.duration || "TBA"}</dd>
          </div>
          <div className="flex items-center gap-2 text-ink-dim col-span-2">
            <Users className="size-3.5 shrink-0 text-ink-faint" aria-hidden="true" />
            <dt className="sr-only">Team size</dt>
            <dd>{teamSizeLabel(event.team_size_min, event.team_size_max)}</dd>
          </div>
        </dl>

        {event.format ? (
          <p className="mt-4 pt-4 border-t border-line text-[0.75rem] text-ink-faint leading-relaxed">
            {event.format}
          </p>
        ) : null}

        <div className="mt-auto pt-5 flex items-center justify-between gap-3">
          <span
            className={cx(
              "font-mono text-[0.6875rem]",
              event.registrationOpen ? "text-accent" : "text-ink-faint",
            )}
          >
            {event.registrationOpen ? "Registration open" : "Registration closed"}
          </span>
          <span className="inline-flex items-center gap-1.5 text-sm text-ink-dim group-hover:text-accent transition-colors">
            View Details
            <ArrowRight
              className="size-3.5 transition-transform duration-300 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </article>
  );
}
