import Link from "next/link";
import {
  ArrowUpRight,
  CalendarRange,
  FileText,
  ListChecks,
  Megaphone,
  Users,
  UserRound,
} from "lucide-react";

import { getAdminStats, listAllEvents, listPublicAnnouncements } from "@/lib/data";
import { getSiteConfig } from "@/lib/config";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Panel, StatusBadge, LinkButton, EmptyState, cx } from "@/components/ui";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Dashboard" };

function StatCard({
  label,
  value,
  icon: Icon,
  href,
  accent,
}: {
  label: string;
  value: number | string;
  icon: typeof Users;
  href?: string;
  accent?: boolean;
}) {
  const body = (
    <Panel
      className={cx(
        "p-4 h-full transition-colors",
        href && "hover:border-line-strong",
        accent && "border-accent/30 bg-accent/[0.04]",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <Icon
          className={cx("size-4", accent ? "text-accent" : "text-ink-faint")}
          aria-hidden="true"
        />
        {href ? <ArrowUpRight className="size-3.5 text-ink-faint" aria-hidden="true" /> : null}
      </div>
      <p className="mt-4 font-mono text-2xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 font-mono text-[0.5625rem] uppercase tracking-[0.16em] text-ink-faint">
        {label}
      </p>
    </Panel>
  );

  return href ? (
    <Link href={href} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}

export default async function AdminDashboard() {
  const [stats, events, announcements, config] = await Promise.all([
    getAdminStats(),
    listAllEvents(),
    listPublicAnnouncements(3),
    getSiteConfig(),
  ]);

  return (
    <>
      <AdminPageHeader
        title="Dashboard"
        description="Everything the public site shows is driven by the data below."
        action={
          <LinkButton href="/" variant="outline" size="sm" target="_blank">
            View public site
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </LinkButton>
        }
      />

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Teams" value={stats.teams} icon={Users} href="/admin/teams" accent />
        <StatCard
          label="Participants"
          value={stats.participants}
          icon={UserRound}
          href="/admin/participants"
        />
        <StatCard
          label="Registered today"
          value={stats.registrationsToday}
          icon={ListChecks}
          href="/admin/registrations"
        />
        <StatCard
          label="Active events"
          value={stats.activeEvents}
          icon={CalendarRange}
          href="/admin/events"
        />
        <StatCard
          label="Active problems"
          value={stats.activeProblems}
          icon={FileText}
          href="/admin/problems"
        />
        <StatCard
          label="Published notices"
          value={stats.publishedAnnouncements}
          icon={Megaphone}
          href="/admin/announcements"
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {/* ------------------------------------------------- event status -- */}
        <Panel className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
              Event status
            </h2>
            <Link
              href="/admin/events"
              className="text-[0.75rem] text-ink-dim hover:text-accent transition-colors"
            >
              Manage
            </Link>
          </div>

          {events.length === 0 ? (
            <EmptyState className="mt-4 border-0 px-0" title="No events yet" />
          ) : (
            <ul className="mt-4 space-y-2">
              {events.map((event) => (
                <li
                  key={event.id}
                  className="flex flex-wrap items-center gap-2 border border-line rounded-[3px] px-3 py-2.5"
                >
                  <span className="font-mono text-[0.6875rem] text-ink-faint">
                    P{event.part_number}
                  </span>
                  <span className="flex-1 min-w-0 truncate text-sm font-medium">{event.name}</span>
                  <StatusBadge status={event.status} />
                  <span
                    className={cx(
                      "font-mono text-[0.5625rem] uppercase tracking-[0.14em]",
                      event.registrationOpen ? "text-accent" : "text-ink-faint",
                    )}
                  >
                    {event.registrationOpen ? "Reg open" : "Reg closed"}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {!config.registrationEnabled ? (
            <p className="mt-3 border border-warn/40 bg-warn/5 rounded-[3px] px-3 py-2 text-[0.75rem] text-warn">
              The global registration switch is OFF — no event is accepting entries.
            </p>
          ) : null}
        </Panel>

        {/* ------------------------------------------------ announcements -- */}
        <Panel className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
              Latest published announcements
            </h2>
            <Link
              href="/admin/announcements"
              className="text-[0.75rem] text-ink-dim hover:text-accent transition-colors"
            >
              Manage
            </Link>
          </div>

          {announcements.length === 0 ? (
            <EmptyState
              className="mt-4 border-0 px-0"
              title="Nothing published"
              description="Drafts stay hidden from the public site."
            />
          ) : (
            <ul className="mt-4 space-y-2">
              {announcements.map((announcement) => (
                <li key={announcement.id} className="border border-line rounded-[3px] px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="flex-1 min-w-0 truncate text-sm font-medium">
                      {announcement.title}
                    </span>
                    <span className="font-mono text-[0.625rem] text-ink-faint shrink-0">
                      {formatDate(announcement.published_at ?? announcement.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-[0.75rem] text-ink-dim line-clamp-2">
                    {announcement.content}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel className="mt-4 p-5">
        <h2 className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
          Common tasks
        </h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <LinkButton href="/admin/scores" size="sm" variant="outline">
            Enter scores
          </LinkButton>
          <LinkButton href="/admin/announcements" size="sm" variant="outline">
            Post an announcement
          </LinkButton>
          <LinkButton href="/admin/problems" size="sm" variant="outline">
            Release a problem
          </LinkButton>
          <LinkButton href="/admin/shortlists" size="sm" variant="outline">
            Publish a shortlist
          </LinkButton>
          <LinkButton href="/admin/settings" size="sm" variant="outline">
            Site settings
          </LinkButton>
        </div>
      </Panel>
    </>
  );
}
