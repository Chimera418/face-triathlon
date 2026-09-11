"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

import { LinkButton, cx } from "@/components/ui";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/#about", label: "About" },
  { href: "/events", label: "Events" },
  { href: "/problems", label: "Problems" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/timeline", label: "Timeline" },
  { href: "/rules", label: "Rules" },
  { href: "/announcements", label: "Announcements" },
  { href: "/prizes", label: "Prizes" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
];

export function Navbar({ siteName }: { siteName: string }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  // Close the mobile menu whenever navigation happens.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock body scroll and allow Escape to dismiss while the drawer is open.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (href: string) => {
    // "About" is an in-page anchor ("/#about"), not a route — split() left its
    // base path as "/", which starts every pathname, so it always came back
    // active no matter what page you were on. Anchor links aren't a "page",
    // so they never get the active treatment.
    if (href.includes("#")) return false;
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  };

  return (
    <header
      className={cx(
        "sticky top-0 z-50 transition-colors duration-300",
        scrolled ? "bg-base/85 backdrop-blur-md border-b border-line" : "bg-transparent border-b border-transparent",
      )}
    >
      <nav aria-label="Main" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 group"
            aria-label={`${siteName} home`}
          >
            <span className="flex items-end gap-[3px]" aria-hidden="true">
              <span className="w-[3px] h-2.5 bg-part1 transition-all duration-300 group-hover:h-3.5" />
              <span className="w-[3px] h-3.5 bg-part2 transition-all duration-300 group-hover:h-4" />
              <span className="w-[3px] h-4.5 bg-accent transition-all duration-300 group-hover:h-5" />
            </span>
            <span className="font-display font-bold tracking-[-0.03em] text-[1.0625rem]">
              {siteName}
            </span>
          </Link>

          {/* Desktop navigation collapses to the drawer below xl. */}
          <ul className="hidden xl:flex items-center gap-0.5">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={isActive(link.href) ? "page" : undefined}
                  className={cx(
                    "px-2.5 py-2 text-[0.8125rem] rounded-[3px] transition-colors",
                    isActive(link.href)
                      ? "text-accent"
                      : "text-ink-dim hover:text-ink hover:bg-elevated",
                  )}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <LinkButton href="/register" size="sm" className="hidden sm:inline-flex">
              Register Now
            </LinkButton>

            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? "Close menu" : "Open menu"}
              className="xl:hidden inline-flex size-9 items-center justify-center rounded-[3px] border border-line text-ink-dim hover:text-ink hover:border-line-strong transition-colors"
            >
              {open ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile / tablet drawer */}
      <div
        id="mobile-nav"
        hidden={!open}
        className="xl:hidden border-t border-line bg-surface max-h-[calc(100dvh-4rem)] overflow-y-auto"
      >
        <ul className="px-4 sm:px-6 py-3">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                className={cx(
                  "flex items-center justify-between py-3 border-b border-line/60 text-sm",
                  isActive(link.href) ? "text-accent" : "text-ink-dim",
                )}
              >
                {link.label}
                <span className="font-mono text-[0.625rem] text-ink-faint">→</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="px-4 sm:px-6 pb-5">
          <LinkButton href="/register" size="md" className="w-full">
            Register Now
          </LinkButton>
        </div>
      </div>
    </header>
  );
}
