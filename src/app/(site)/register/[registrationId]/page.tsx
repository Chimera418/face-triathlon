import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";

import { getRegistrationDetail } from "@/lib/data";
import { getSiteConfig } from "@/lib/config";
import { PageBody } from "@/components/site/PageHeader";
import { LinkButton, Panel, StatusBadge, Chip } from "@/components/ui";
import { PrintButton } from "@/components/site/PrintButton";
import { formatDate, teamSizeLabel } from "@/lib/format";

export const metadata: Metadata = {
  title: "Registration confirmed",
  // A confirmation slip is private to whoever holds the ID.
  robots: { index: false, follow: false },
};

export default async function ConfirmationPage({
  params,
}: {
  params: Promise<{ registrationId: string }>;
}) {
  const { registrationId } = await params;
  const [detail, config] = await Promise.all([
    getRegistrationDetail(registrationId),
    getSiteConfig(),
  ]);
  if (!detail) notFound();

  const { team, event, participants } = detail;

  return (
    <PageBody className="max-w-3xl">
      <div className="no-print flex items-center gap-3 text-accent">
        <CheckCircle2 className="size-6" aria-hidden="true" />
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Registration confirmed</h1>
      </div>

      <p className="no-print mt-3 text-ink-dim">
        Keep your registration ID safe — it is your reference for every query about this team.
      </p>

      <Panel className="print-panel mt-8 p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-line">
          <div>
            <p className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
              {config.siteName} · Registration slip
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight">{team.team_name}</h2>
          </div>
          <StatusBadge status={team.status} />
        </div>

        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <dt className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-ink-faint">
              Registration ID
            </dt>
            <dd className="mt-1.5 font-mono text-lg font-semibold text-accent break-all">
              {team.registration_id}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-ink-faint">
              Team ID
            </dt>
            <dd className="mt-1.5 font-mono text-lg font-semibold break-all">{team.team_code}</dd>
          </div>
          <div>
            <dt className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-ink-faint">
              Event
            </dt>
            <dd className="mt-1.5">
              Part {event.part_number} — {event.name}
            </dd>
          </div>
          <div>
            <dt className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-ink-faint">
              Event date
            </dt>
            <dd className="mt-1.5">{formatDate(event.event_date)}</dd>
          </div>
          <div>
            <dt className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-ink-faint">
              Registered on
            </dt>
            <dd className="mt-1.5">{formatDate(team.created_at)}</dd>
          </div>
          <div>
            <dt className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-ink-faint">
              Team size
            </dt>
            <dd className="mt-1.5">
              {participants.length} of {teamSizeLabel(event.team_size_min, event.team_size_max)}
            </dd>
          </div>
        </dl>

        <div className="mt-8 pt-6 border-t border-line">
          <h3 className="font-mono text-[0.625rem] uppercase tracking-[0.16em] text-ink-faint">
            Participants
          </h3>
          <ul className="mt-4 space-y-3">
            {participants.map((participant) => (
              <li
                key={participant.id}
                className="flex flex-wrap items-center justify-between gap-2 border border-line rounded-[3px] px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="font-medium">
                    {participant.name}
                    {participant.is_leader === 1 ? (
                      <span className="ml-2 font-mono text-[0.5625rem] uppercase tracking-[0.14em] text-accent">
                        Leader
                      </span>
                    ) : null}
                  </p>
                  <p className="text-[0.8125rem] text-ink-dim">{participant.college}</p>
                </div>
                <div className="text-right">
                  <p className="text-[0.8125rem] text-ink-dim break-all">{participant.email}</p>
                  <p className="font-mono text-[0.75rem] text-ink-faint">{participant.phone}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {config.contactEmail ? (
          <p className="mt-6 pt-6 border-t border-line text-[0.8125rem] text-ink-dim">
            Questions? Email{" "}
            <a href={`mailto:${config.contactEmail}`} className="text-accent">
              {config.contactEmail}
            </a>{" "}
            and quote your registration ID.
          </p>
        ) : null}
      </Panel>

      <div className="no-print mt-6 flex flex-wrap gap-3">
        <PrintButton />
        <LinkButton href={`/events/${event.slug}`} variant="outline">
          Event details
        </LinkButton>
        <LinkButton href="/leaderboard" variant="ghost">
          View leaderboard
        </LinkButton>
      </div>

      <Chip className="no-print mt-6">
        Tip: bookmark this page — it is reachable only with your registration ID.
      </Chip>
    </PageBody>
  );
}
