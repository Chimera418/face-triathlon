import { Mail, Users } from "lucide-react";

import { Panel, EmptyState } from "@/components/ui";
import type { SiteConfig } from "@/lib/config";

/**
 * Contact details. Only channels that are actually configured are rendered —
 * an unconfigured social link shows a setup hint instead of an invented URL.
 */
export function ContactPanel({ config }: { config: SiteConfig }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Panel className="p-6">
        <h3 className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
          Organised by
        </h3>
        <p className="mt-3 text-xl font-bold tracking-tight">{config.club}</p>
        {config.venue ? <p className="mt-2 text-sm text-ink-dim">{config.venue}</p> : null}

        {config.contactEmail ? (
          <a
            href={`mailto:${config.contactEmail}`}
            className="mt-5 inline-flex items-center gap-2 text-sm text-accent hover:underline underline-offset-4"
          >
            <Mail className="size-3.5" aria-hidden="true" />
            {config.contactEmail}
          </a>
        ) : (
          <p className="mt-5 font-mono text-[0.6875rem] text-ink-faint">
            No official email configured yet.
          </p>
        )}
      </Panel>

      <Panel className="p-6">
        <h3 className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
          Organising team
        </h3>
        {config.organizingTeam.length === 0 ? (
          <p className="mt-3 text-sm text-ink-dim">
            Team contacts will be published closer to the event.
          </p>
        ) : (
          <ul className="mt-4 space-y-3.5">
            {config.organizingTeam.map((member) => (
              <li key={`${member.name}-${member.role}`} className="flex items-start gap-3">
                <Users className="size-3.5 mt-1 text-ink-faint shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-medium">{member.name}</p>
                  <p className="text-[0.75rem] text-ink-faint">{member.role}</p>
                  {member.email ? (
                    <a
                      href={`mailto:${member.email}`}
                      className="text-[0.75rem] text-ink-dim hover:text-accent transition-colors break-all"
                    >
                      {member.email}
                    </a>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="p-6">
        <h3 className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
          Community
        </h3>
        {config.socials.length === 0 ? (
          <EmptyState
            className="mt-4 border-0 px-0 py-6"
            title="No community links yet"
            description="Add Discord, WhatsApp or social links from Admin → Settings and they will appear here."
          />
        ) : (
          <ul className="mt-4 grid gap-2">
            {config.socials.map((social) => (
              <li key={social.key}>
                <a
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 border border-line rounded-[3px] px-3 py-2.5 text-sm text-ink-dim hover:text-accent hover:border-accent/40 transition-colors"
                >
                  {social.label}
                  <span aria-hidden="true" className="font-mono text-[0.625rem]">
                    ↗
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
