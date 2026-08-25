"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BarChart3,
  CalendarRange,
  ClipboardList,
  FileQuestion,
  FileText,
  Gauge,
  ListChecks,
  LogOut,
  Megaphone,
  Menu,
  ScrollText,
  Settings,
  Trophy,
  Users,
  UserRound,
  X,
} from "lucide-react";

import { cx } from "@/components/ui";

const GROUPS: Array<{ label: string; links: Array<{ href: string; label: string; icon: typeof Gauge }> }> = [
  {
    label: "Overview",
    links: [{ href: "/admin", label: "Dashboard", icon: Gauge }],
  },
  {
    label: "Competition",
    links: [
      { href: "/admin/events", label: "Events", icon: CalendarRange },
      { href: "/admin/problems", label: "Problem Statements", icon: FileText },
      { href: "/admin/scores", label: "Scores", icon: ClipboardList },
      { href: "/admin/leaderboard", label: "Leaderboard", icon: BarChart3 },
    ],
  },
  {
    label: "Participants",
    links: [
      { href: "/admin/registrations", label: "Registrations", icon: ListChecks },
      { href: "/admin/teams", label: "Teams", icon: Users },
      { href: "/admin/participants", label: "Participants", icon: UserRound },
      { href: "/admin/shortlists", label: "Shortlists", icon: ListChecks },
      { href: "/admin/results", label: "Results", icon: Trophy },
    ],
  },
  {
    label: "Content",
    links: [
      { href: "/admin/announcements", label: "Announcements", icon: Megaphone },
      { href: "/admin/timeline", label: "Timeline", icon: CalendarRange },
      { href: "/admin/prizes", label: "Prizes", icon: Award },
      { href: "/admin/faqs", label: "FAQ", icon: FileQuestion },
      { href: "/admin/rules", label: "Rules", icon: ScrollText },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function AdminSidebar({ email }: { email: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  async function signOut() {
    setSigningOut(true);
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const navigation = (
    <nav aria-label="Admin sections" className="flex-1 overflow-y-auto px-3 py-4">
      {GROUPS.map((group) => (
        <div key={group.label} className="mb-5">
          <p className="px-2 mb-2 font-mono text-[0.5625rem] uppercase tracking-[0.18em] text-ink-faint">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.links.map((link) => {
              const active =
                link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
              const Icon = link.icon;

              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "flex items-center gap-2.5 px-2 py-2 rounded-[3px] text-[0.8125rem] transition-colors",
                      active
                        ? "bg-accent/10 text-accent"
                        : "text-ink-dim hover:text-ink hover:bg-elevated",
                    )}
                  >
                    <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const footer = (
    <div className="border-t border-line p-3">
      <p className="px-2 py-1 font-mono text-[0.625rem] text-ink-faint truncate" title={email}>
        {email}
      </p>
      <button
        type="button"
        onClick={() => void signOut()}
        disabled={signingOut}
        className="mt-1 flex w-full items-center gap-2.5 px-2 py-2 rounded-[3px] text-[0.8125rem] text-ink-dim hover:text-danger hover:bg-danger/5 transition-colors disabled:opacity-50"
      >
        <LogOut className="size-3.5" aria-hidden="true" />
        {signingOut ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="lg:hidden sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-line bg-base/90 backdrop-blur px-4">
        <Link href="/admin" className="flex items-center gap-2">
          <span className="flex items-end gap-[3px]" aria-hidden="true">
            <span className="w-[3px] h-2 bg-part1" />
            <span className="w-[3px] h-3 bg-part2" />
            <span className="w-[3px] h-4 bg-accent" />
          </span>
          <span className="font-display font-bold text-sm tracking-tight">Admin</span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="admin-nav"
          aria-label={open ? "Close navigation" : "Open navigation"}
          className="inline-flex size-9 items-center justify-center rounded-[3px] border border-line text-ink-dim"
        >
          {open ? <X className="size-4" /> : <Menu className="size-4" />}
        </button>
      </div>

      {open ? (
        <div
          id="admin-nav"
          className="lg:hidden fixed inset-x-0 top-14 bottom-0 z-40 flex flex-col bg-surface border-t border-line"
        >
          {navigation}
          {footer}
        </div>
      ) : null}

      {/* Desktop rail */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-60 flex-col border-r border-line bg-surface">
        <div className="flex h-16 items-center gap-2.5 px-5 border-b border-line">
          <Link href="/" className="flex items-center gap-2.5" title="Back to public site">
            <span className="flex items-end gap-[3px]" aria-hidden="true">
              <span className="w-[3px] h-2.5 bg-part1" />
              <span className="w-[3px] h-3.5 bg-part2" />
              <span className="w-[3px] h-4.5 bg-accent" />
            </span>
            <span className="font-display font-bold tracking-[-0.03em]">TRIALATHON</span>
          </Link>
        </div>
        {navigation}
        {footer}
      </aside>
    </>
  );
}
