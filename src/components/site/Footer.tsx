import Link from "next/link";
import { Mail } from "lucide-react";

import type { SiteConfig } from "@/lib/config";

const COLUMNS = [
  {
    title: "Compete",
    links: [
      { href: "/events", label: "Events" },
      { href: "/problems", label: "Problem Statements" },
      { href: "/leaderboard", label: "Live Leaderboard" },
      { href: "/register", label: "Register" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/rules", label: "Rules & Guidelines" },
      { href: "/timeline", label: "Timeline" },
      { href: "/faq", label: "FAQ" },
      { href: "/results", label: "Results & Shortlists" },
    ],
  },
  {
    title: "More",
    links: [
      { href: "/announcements", label: "Announcements" },
      { href: "/prizes", label: "Prizes" },
      { href: "/contact", label: "Contact" },
      { href: "/admin", label: "Organiser Login" },
    ],
  },
];

export function Footer({ config }: { config: SiteConfig }) {
  return (
    <footer className="border-t border-line bg-surface mt-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="flex items-end gap-[3px]" aria-hidden="true">
                <span className="w-[3px] h-2.5 bg-part1" />
                <span className="w-[3px] h-3.5 bg-part2" />
                <span className="w-[3px] h-4.5 bg-accent" />
              </span>
              <span className="font-display font-bold tracking-[-0.03em] text-lg">
                {config.siteName}
              </span>
            </div>
            <p className="mt-4 text-sm text-ink-dim leading-relaxed max-w-sm">
              {config.description}
            </p>

            {config.contactEmail ? (
              <a
                href={`mailto:${config.contactEmail}`}
                className="mt-5 inline-flex items-center gap-2 text-sm text-ink-dim hover:text-accent transition-colors"
              >
                <Mail className="size-3.5" aria-hidden="true" />
                {config.contactEmail}
              </a>
            ) : null}

            {/* Only links that are actually configured are rendered. */}
            {config.socials.length > 0 ? (
              <ul className="mt-5 flex flex-wrap gap-2">
                {config.socials.map((social) => (
                  <li key={social.key}>
                    <a
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center border border-line px-2.5 py-1.5 rounded-[3px] font-mono text-[0.6875rem] text-ink-dim hover:text-accent hover:border-accent/40 transition-colors"
                    >
                      {social.label}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="font-mono text-[0.625rem] uppercase tracking-[0.18em] text-ink-faint">
                {column.title}
              </h2>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-ink-dim hover:text-accent transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 pt-6 border-t border-line flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <p className="font-mono text-[0.6875rem] text-ink-faint">
            © {new Date().getFullYear()} {config.siteName} · {config.organizer}
          </p>
          <p className="font-mono text-[0.6875rem] text-ink-faint">Solve. Break. Build.</p>
        </div>
      </div>
    </footer>
  );
}
