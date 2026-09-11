import "server-only";

import { cache } from "react";

import { all } from "./db";
import { cachedRead, TAG, TTL } from "./cache";

/**
 * Central site configuration.
 *
 * Defaults live here; every value can be overridden from Admin → Settings and is
 * stored in the `settings` table. Components read this instead of hardcoding
 * names, dates, emails or links.
 *
 * Both getters are wrapped in React's `cache()`: several places on one page
 * read the config (the layout, the hero, the footer, `listPublicEvents`'s
 * registration-switch check...) and over a network-backed Postgres connection
 * that would otherwise be one round trip per call. `cache()` dedupes those
 * into a single query per request/render pass.
 */

export const SETTING_KEYS = [
  "site.name",
  "site.tagline",
  "site.description",
  "event.start_date",
  "event.end_date",
  "event.venue",
  "event.mode",
  "event.organizer",
  "contact.email",
  "contact.club",
  "contact.team",
  "social.instagram",
  "social.discord",
  "social.whatsapp",
  "social.linkedin",
  "social.github",
  "social.x",
  "registration.enabled",
] as const;

export type SettingKey = (typeof SETTING_KEYS)[number];

/**
 * Defaults. Social links are intentionally blank — the UI renders only the ones
 * that are actually configured rather than inventing URLs.
 */
const DEFAULTS: Record<SettingKey, string> = {
  "site.name": "TRIALATHON",
  "site.tagline": "Three stages. One ultimate challenge.",
  "site.description":
    "A multi-stage technical competition combining competitive coding, cybersecurity and building real products.",
  "event.start_date": "",
  "event.end_date": "",
  "event.venue": "",
  "event.mode": "Hybrid",
  "event.organizer": "FACE Club",
  "contact.email": "",
  "contact.club": "FACE Club",
  "contact.team": "[]",
  "social.instagram": "",
  "social.discord": "",
  "social.whatsapp": "",
  "social.linkedin": "",
  "social.github": "",
  "social.x": "",
  "registration.enabled": "1",
};

export interface TeamContact {
  name: string;
  role: string;
  email?: string;
  phone?: string;
}

export interface SiteConfig {
  siteName: string;
  tagline: string;
  description: string;
  eventStartDate: string;
  eventEndDate: string;
  venue: string;
  mode: string;
  organizer: string;
  contactEmail: string;
  club: string;
  organizingTeam: TeamContact[];
  /** Only entries with a non-empty URL are included. */
  socials: Array<{ key: string; label: string; url: string }>;
  registrationEnabled: boolean;
}

const SOCIAL_LABELS: Record<string, string> = {
  "social.instagram": "Instagram",
  "social.discord": "Discord",
  "social.whatsapp": "WhatsApp",
  "social.linkedin": "LinkedIn",
  "social.github": "GitHub",
  "social.x": "X",
};

function parseTeam(raw: string): TeamContact[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is TeamContact =>
        typeof entry === "object" && entry !== null && typeof (entry as TeamContact).name === "string",
    );
  } catch {
    return [];
  }
}

/**
 * Cross-request cache: the settings row set is read on essentially every page
 * (layout, hero, footer, registration windows) but written only from
 * Admin → Settings, so re-querying it per request is pure latency.
 */
const readSettingsMap = cachedRead(
  async (): Promise<Record<SettingKey, string>> => {
    const rows = await all<{ key: string; value: string }>("SELECT key, value FROM settings");
    const map = { ...DEFAULTS };
    for (const row of rows) {
      if ((SETTING_KEYS as readonly string[]).includes(row.key)) {
        map[row.key as SettingKey] = row.value;
      }
    }
    return map;
  },
  ["settings-map"],
  { tags: [TAG.settings], revalidate: TTL.config },
);

/** Raw key/value map, defaults merged with database overrides. */
export const getSettingsMap = cache(readSettingsMap);

export const getSiteConfig = cache(async (): Promise<SiteConfig> => {
  const s = await getSettingsMap();

  const socials = Object.entries(SOCIAL_LABELS)
    .map(([key, label]) => ({ key, label, url: s[key as SettingKey]?.trim() ?? "" }))
    .filter((entry) => entry.url.length > 0);

  return {
    siteName: s["site.name"] || DEFAULTS["site.name"],
    tagline: s["site.tagline"],
    description: s["site.description"],
    eventStartDate: s["event.start_date"],
    eventEndDate: s["event.end_date"],
    venue: s["event.venue"],
    mode: s["event.mode"],
    organizer: s["event.organizer"],
    contactEmail: s["contact.email"].trim(),
    club: s["contact.club"],
    organizingTeam: parseTeam(s["contact.team"]),
    socials,
    registrationEnabled: s["registration.enabled"] !== "0",
  };
});

/** Human label for a settings key, used by the admin settings form. */
export const SETTING_LABELS: Record<SettingKey, string> = {
  "site.name": "Site name",
  "site.tagline": "Tagline",
  "site.description": "Short description",
  "event.start_date": "Event start date (YYYY-MM-DD)",
  "event.end_date": "Event end date (YYYY-MM-DD)",
  "event.venue": "Venue",
  "event.mode": "Mode (Online / Offline / Hybrid)",
  "event.organizer": "Organizer",
  "contact.email": "Official email",
  "contact.club": "Club name",
  "contact.team": "Organizing team (JSON array)",
  "social.instagram": "Instagram URL",
  "social.discord": "Discord invite URL",
  "social.whatsapp": "WhatsApp group URL",
  "social.linkedin": "LinkedIn URL",
  "social.github": "GitHub URL",
  "social.x": "X (Twitter) URL",
  "registration.enabled": "Registration master switch (1 = on, 0 = off)",
};
