/**
 * Formatting helpers shared by server and client components.
 *
 * Everything pins locale and time zone explicitly: the server and the browser
 * must produce byte-identical strings or React reports a hydration mismatch.
 */

const LOCALE = "en-GB";
const TZ = "UTC";

/**
 * Parses every timestamp shape the app stores, all of which are UTC:
 *   "2026-08-25"                 date only (event_date)
 *   "2026-08-25 08:20:15"        SQLite datetime('now')
 *   "2026-08-25T08:20"           datetime-local from an admin form
 *   "2026-08-25T08:20:15.000Z"   ISO from new Date().toISOString()
 */
export function parseStamp(value: string | null | undefined): Date | null {
  if (!value) return null;

  const text = value.trim();
  if (text.length === 0) return null;

  // Date only.
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return new Date(`${text}T00:00:00Z`);

  // SQLite "YYYY-MM-DD HH:MM:SS" — normalise the separator and mark it UTC.
  let normalised = text.replace(" ", "T");

  // "YYYY-MM-DDTHH:MM" from <input type="datetime-local">.
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(normalised)) normalised += ":00";

  // Add the UTC marker unless the string already carries a zone offset.
  if (!/[Zz]$|[+-]\d{2}:?\d{2}$/.test(normalised)) normalised += "Z";

  const date = new Date(normalised);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value: string | null | undefined, fallback = "TBA"): string {
  const date = parseStamp(value);
  if (!date) return fallback;

  return new Intl.DateTimeFormat(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: TZ,
  }).format(date);
}

export function formatDateTime(value: string | null | undefined, fallback = "TBA"): string {
  const date = parseStamp(value);
  if (!date) return fallback;

  return new Intl.DateTimeFormat(LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: TZ,
  }).format(date);
}

/** "3 Sep 2026 – 5 Sep 2026", collapsing to one date when they match. */
export function formatDateRange(start?: string, end?: string): string {
  if (!start && !end) return "Dates to be announced";
  if (!end || start === end) return formatDate(start);
  if (!start) return formatDate(end);
  return `${formatDate(start)} – ${formatDate(end)}`;
}

/** Relative time for "last updated" labels. Always past-tense and coarse. */
export function timeAgo(value: string | null | undefined, now: number = Date.now()): string {
  const date = parseStamp(value);
  if (!date) return "never";

  const seconds = Math.max(0, Math.floor((now - date.getTime()) / 1000));
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;

  return formatDate(value);
}

/** Team size label: "1–3 members" or "Exactly 2 members". */
export function teamSizeLabel(min: number, max: number): string {
  if (min === max) return `${min} member${min === 1 ? "" : "s"}`;
  return `${min}–${max} members`;
}

export function formatScore(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
