import "server-only";

import { all, get, run, transaction, isUniqueViolation, type RunResult } from "./db";
import * as SQL from "./domain/sql";
import { rankRows, aggregateOverall, type RankableRow } from "./domain/ranking";
import { generateRegistrationId, generateTeamCode } from "./domain/ids";
import { checkTeamSize, type RegistrationInput } from "./domain/validation";
import { getSiteConfig } from "./config";
import { parseStamp } from "./format";
import { cachedRead, TAG, TTL } from "./cache";
import type {
  AnnouncementRow,
  EventDto,
  EventRow,
  FaqRow,
  LeaderboardEntry,
  LeaderboardPayload,
  ParticipantRow,
  PrizeRow,
  ProblemRow,
  ResultRow,
  RuleRow,
  ShortlistRow,
  TeamRow,
  TimelineRow,
} from "./types";

/**
 * Every read/write the app performs. Public reads go through `domain/sql.ts`.
 *
 * Everything here is async — Postgres access is over the network, unlike the
 * original embedded SQLite file, so every call site awaits these now.
 */

/* ------------------------------------------------------------------ events -- */

function parseJsonArray(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

/** Registration is open only if status, date window and master switch all agree. */
function isRegistrationOpen(row: EventRow, masterSwitch: boolean): boolean {
  if (!masterSwitch) return false;
  if (row.status !== "registration_open") return false;

  const now = Date.now();
  if (row.registration_open_at) {
    const opens = Date.parse(row.registration_open_at);
    if (Number.isFinite(opens) && now < opens) return false;
  }
  if (row.registration_close_at) {
    const closes = Date.parse(row.registration_close_at);
    if (Number.isFinite(closes) && now > closes) return false;
  }
  return true;
}

export function toEventDto(row: EventRow, masterSwitch = true): EventDto {
  const { focus_areas, rules, ...rest } = row;
  return {
    ...rest,
    focusAreas: parseJsonArray(focus_areas),
    ruleList: parseJsonArray(rules),
    registrationOpen: isRegistrationOpen(row, masterSwitch),
  };
}

async function readPublicEvents(): Promise<EventDto[]> {
  const masterSwitch = (await getSiteConfig()).registrationEnabled;
  const rows = await all<EventRow>(SQL.PUBLIC_EVENTS);
  return rows.map((row) => toEventDto(row, masterSwitch));
}

async function readPublicEvent(slug: string): Promise<EventDto | null> {
  const row = await get<EventRow>(SQL.PUBLIC_EVENT_BY_SLUG, slug);
  if (!row) return null;
  return toEventDto(row, (await getSiteConfig()).registrationEnabled);
}

export async function listAllEvents(): Promise<EventDto[]> {
  const rows = await all<EventRow>("SELECT * FROM events ORDER BY part_number ASC");
  return rows.map((r) => toEventDto(r));
}

export async function getEventById(id: number): Promise<EventDto | null> {
  const row = await get<EventRow>("SELECT * FROM events WHERE id = ?", id);
  return row ? toEventDto(row) : null;
}

/* --------------------------------------------------------------- problems -- */

export interface ProblemFilters {
  event?: string;
  category?: string;
  difficulty?: string;
  status?: string;
}

/**
 * The released problem set, unfiltered. Filtering happens in `listPublicProblems`
 * *outside* the cache on purpose: every filter combination then shares this one
 * cache entry and this one query, instead of each combination getting its own
 * entry that re-fetches the same rows.
 */
function readPublicProblems(): Promise<ProblemRow[]> {
  return all<ProblemRow>(SQL.PUBLIC_PROBLEMS);
}

function readProblemsForEvent(eventId: number, publicOnly: boolean): Promise<ProblemRow[]> {
  return publicOnly
    ? all<ProblemRow>(
        `SELECT p.* FROM problem_statements p
         JOIN events e ON e.id = p.event_id
         WHERE p.event_id = ? AND p.published = 1 AND e.problems_visible = 1
         ORDER BY p.problem_code ASC`,
        eventId,
      )
    : all<ProblemRow>(
        "SELECT * FROM problem_statements WHERE event_id = ? ORDER BY problem_code ASC",
        eventId,
      );
}

export function listAllProblems(): Promise<ProblemRow[]> {
  return all<ProblemRow>(
    `SELECT p.*, e.name AS event_name, e.slug AS event_slug, e.part_number AS event_part
     FROM problem_statements p JOIN events e ON e.id = p.event_id
     ORDER BY e.part_number ASC, p.problem_code ASC`,
  );
}

export function getProblemById(id: number): Promise<ProblemRow | null> {
  return get<ProblemRow>("SELECT * FROM problem_statements WHERE id = ?", id);
}



/* ------------------------------------------------------------ leaderboard -- */

interface LeaderboardRow extends RankableRow {
  teamName: string;
  teamCode: string;
  updatedAt: string | null;
}

function toRankable(row: {
  team_id: number;
  team_name: string;
  team_code: string;
  score: number;
  problems_solved: number;
  penalty: number;
  time_seconds: number;
  updated_at: string;
}): LeaderboardRow {
  return {
    teamId: row.team_id,
    teamName: row.team_name,
    teamCode: row.team_code,
    score: row.score,
    problemsSolved: row.problems_solved,
    penalty: row.penalty,
    timeSeconds: row.time_seconds,
    updatedAt: row.updated_at,
  };
}

/**
 * Builds a ranked leaderboard for one event slug, or the aggregate standings
 * when `scope` is "overall". Ranks are computed here on every read.
 */
async function readLeaderboard(scope: string): Promise<LeaderboardPayload> {
  const generatedAt = new Date().toISOString();

  if (scope === "overall") {
    const raw = await all<Parameters<typeof toRankable>[0]>(SQL.PUBLIC_LEADERBOARD_OVERALL);
    const rows = raw.map(toRankable);

    // A team enters each part as its own row, so the overall standings are
    // grouped by team identity (name) rather than by per-event row id.
    const keyByName = new Map<string, number>();
    const display = new Map<number, { name: string; code: string }>();
    const latest = new Map<number, string | null>();

    const keyed = rows.map((row) => {
      const identity = row.teamName.trim().toLowerCase();
      let key = keyByName.get(identity);
      if (key === undefined) {
        key = keyByName.size + 1;
        keyByName.set(identity, key);
        display.set(key, { name: row.teamName, code: row.teamCode });
      }
      const seen = latest.get(key) ?? null;
      if (row.updatedAt && (!seen || row.updatedAt > seen)) latest.set(key, row.updatedAt);
      return { ...row, teamId: key };
    });

    const ranked = rankRows(aggregateOverall(keyed), "points");
    const entries: LeaderboardEntry[] = ranked.map((row) => ({
      rank: row.rank,
      teamId: row.teamId,
      teamName: display.get(row.teamId)?.name ?? "Unknown team",
      teamCode: display.get(row.teamId)?.code ?? "",
      score: row.score,
      problemsSolved: row.problemsSolved,
      penalty: row.penalty,
      timeSeconds: row.timeSeconds,
      updatedAt: latest.get(row.teamId) ?? null,
    }));

    return {
      scope: "overall",
      eventName: "Overall TRIALATHON",
      scoringType: "points",
      entries,
      generatedAt,
      lastScoreUpdate: maxUpdatedAt(rows),
    };
  }

  const event = await get<EventRow>("SELECT * FROM events WHERE slug = ?", scope);
  const raw = await all<Parameters<typeof toRankable>[0]>(SQL.PUBLIC_LEADERBOARD_BY_EVENT, scope);
  const rows = raw.map(toRankable);
  const scoringType = event?.scoring_type ?? "points";

  const entries: LeaderboardEntry[] = rankRows(rows, scoringType).map((row) => ({
    rank: row.rank,
    teamId: row.teamId,
    teamName: row.teamName,
    teamCode: row.teamCode,
    score: row.score,
    problemsSolved: row.problemsSolved,
    penalty: row.penalty,
    timeSeconds: row.timeSeconds,
    updatedAt: row.updatedAt,
  }));

  return {
    scope,
    eventName: event?.name ?? "Leaderboard",
    scoringType,
    entries,
    generatedAt,
    lastScoreUpdate: maxUpdatedAt(rows),
  };
}

function maxUpdatedAt(rows: Array<{ updatedAt: string | null }>): string | null {
  let latest: string | null = null;
  for (const row of rows) {
    if (row.updatedAt && (!latest || row.updatedAt > latest)) latest = row.updatedAt;
  }
  return latest;
}

/** Slugs of events whose leaderboard is currently public, for the filter tabs. */
function readLeaderboardScopes(): Promise<Array<{ slug: string; name: string; part: number }>> {
  return all<{ slug: string; name: string; part: number }>(
    `SELECT slug, name, part_number AS part FROM events
     WHERE leaderboard_visible = 1 AND status <> 'draft'
     ORDER BY part_number ASC`,
  );
}

/* ----------------------------------------------------------- announcements -- */

async function readPublicAnnouncements(limit?: number): Promise<AnnouncementRow[]> {
  const rows = await all<AnnouncementRow>(SQL.PUBLIC_ANNOUNCEMENTS);
  return limit ? rows.slice(0, limit) : rows;
}

export function listAllAnnouncements(): Promise<AnnouncementRow[]> {
  return all<AnnouncementRow>(
    `SELECT * FROM announcements
     ORDER BY pinned DESC, COALESCE(published_at, created_at) DESC, id DESC`,
  );
}

/* ---------------------------------------------------------- registrations -- */

export interface RegistrationResult {
  registrationId: string;
  teamCode: string;
  teamId: number;
}

export class RegistrationError extends Error {
  constructor(
    message: string,
    readonly field?: string,
  ) {
    super(message);
  }
}

/**
 * Creates a team and its participants atomically.
 *
 * Re-checks everything the client was told (event exists, registration open,
 * team size, duplicate names) against live database state — the browser's
 * validation is a convenience, never the authority.
 */
export async function createRegistration(input: RegistrationInput): Promise<RegistrationResult> {
  const masterSwitch = (await getSiteConfig()).registrationEnabled;
  const eventRow = await get<EventRow>("SELECT * FROM events WHERE slug = ?", input.eventSlug);

  if (!eventRow || eventRow.status === "draft") {
    throw new RegistrationError("That event is not available.", "eventSlug");
  }
  if (!isRegistrationOpen(eventRow, masterSwitch)) {
    throw new RegistrationError("Registration for this event is currently closed.", "eventSlug");
  }

  const sizeError = checkTeamSize(input.members.length, {
    teamSizeMin: eventRow.team_size_min,
    teamSizeMax: eventRow.team_size_max,
  });
  if (sizeError) throw new RegistrationError(sizeError, "members");

  const duplicateName = await get<{ id: number }>(
    "SELECT id FROM teams WHERE event_id = ? AND lower(team_name) = lower(?)",
    eventRow.id,
    input.teamName,
  );
  if (duplicateName) {
    throw new RegistrationError("That team name is already taken for this event.", "teamName");
  }

  // One person may not join the same event twice, even under a different team.
  for (const member of input.members) {
    const existing = await get<{ id: number }>(
      `SELECT p.id FROM participants p
       JOIN teams t ON t.id = p.team_id
       WHERE t.event_id = ? AND lower(p.email) = lower(?)
         AND t.status NOT IN ('withdrawn','disqualified')`,
      eventRow.id,
      member.email,
    );
    if (existing) {
      throw new RegistrationError(
        `${member.email} is already registered for this event.`,
        "members",
      );
    }
  }

  return transaction(async () => {
    // The transaction serialises this read against concurrent registrations for
    // the same event, so the sequence number below cannot collide under load.
    const used = await get<{ count: number }>(
      "SELECT COUNT(*) AS count FROM teams WHERE event_id = ?",
      eventRow.id,
    );

    let teamId = 0;
    let registrationId = "";
    let teamCode = "";

    for (let attempt = 0; attempt < 8; attempt++) {
      registrationId = generateRegistrationId();
      teamCode = generateTeamCode(eventRow.part_number, (used?.count ?? 0) + 1 + attempt);
      try {
        const result = await run(
          `INSERT INTO teams (team_name, registration_id, team_code, event_id, status)
           VALUES (?, ?, ?, ?, 'registered') RETURNING id`,
          input.teamName,
          registrationId,
          teamCode,
          eventRow.id,
        );
        teamId = result.lastInsertRowid;
        break;
      } catch (error) {
        if (!isUniqueViolation(error) || attempt === 7) throw error;
      }
    }

    for (const [index, member] of input.members.entries()) {
      await run(
        `INSERT INTO participants (team_id, name, college, email, phone, is_leader)
         VALUES (?, ?, ?, ?, ?, ?)`,
        teamId,
        member.name,
        member.college,
        member.email,
        member.phone,
        index === 0 ? 1 : 0,
      );
    }

    // Seed a zero score row so the team appears on the leaderboard immediately.
    await run("INSERT INTO scores (team_id, event_id) VALUES (?, ?)", teamId, eventRow.id);

    return { registrationId, teamCode, teamId };
  });
}

export interface RegistrationDetail {
  team: TeamRow;
  event: EventDto;
  participants: ParticipantRow[];
}

/**
 * Confirmation lookup by registration ID. The ID is a high-entropy random code
 * that acts as the bearer token for this receipt — participant contact details
 * are never listed publicly or enumerable.
 */
export async function getRegistrationDetail(registrationId: string): Promise<RegistrationDetail | null> {
  const team = await get<TeamRow>("SELECT * FROM teams WHERE registration_id = ?", registrationId);
  if (!team) return null;

  const eventRow = await get<EventRow>("SELECT * FROM events WHERE id = ?", team.event_id);
  if (!eventRow) return null;

  const participants = await all<ParticipantRow>(
    "SELECT * FROM participants WHERE team_id = ? ORDER BY is_leader DESC, id ASC",
    team.id,
  );

  return { team, event: toEventDto(eventRow), participants };
}

/* ------------------------------------------------------------------ teams -- */

export interface TeamListItem extends TeamRow {
  event_name: string;
  event_slug: string;
  part_number: number;
  member_count: number;
  score: number | null;
}

export async function listTeams(
  filters: { event?: string; status?: string; q?: string } = {},
): Promise<TeamListItem[]> {
  const rows = await all<TeamListItem>(
    `SELECT t.*, e.name AS event_name, e.slug AS event_slug, e.part_number,
            (SELECT COUNT(*) FROM participants p WHERE p.team_id = t.id) AS member_count,
            (SELECT s.score FROM scores s WHERE s.team_id = t.id AND s.event_id = t.event_id) AS score
     FROM teams t JOIN events e ON e.id = t.event_id
     ORDER BY t.created_at DESC, t.id DESC`,
  );

  const query = filters.q?.trim().toLowerCase();
  return rows.filter((team) => {
    if (filters.event && team.event_slug !== filters.event) return false;
    if (filters.status && team.status !== filters.status) return false;
    if (query) {
      const haystack = `${team.team_name} ${team.registration_id} ${team.team_code}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export function getTeamById(id: number): Promise<TeamListItem | null> {
  return get<TeamListItem>(
    `SELECT t.*, e.name AS event_name, e.slug AS event_slug, e.part_number,
            (SELECT COUNT(*) FROM participants p WHERE p.team_id = t.id) AS member_count,
            (SELECT s.score FROM scores s WHERE s.team_id = t.id AND s.event_id = t.event_id) AS score
     FROM teams t JOIN events e ON e.id = t.event_id WHERE t.id = ?`,
    id,
  );
}

export function listParticipants(teamId: number): Promise<ParticipantRow[]> {
  return all<ParticipantRow>(
    "SELECT * FROM participants WHERE team_id = ? ORDER BY is_leader DESC, id ASC",
    teamId,
  );
}

export interface ParticipantListItem extends ParticipantRow {
  team_name: string;
  team_code: string;
  event_name: string;
  event_slug: string;
}

export function listAllParticipants(): Promise<ParticipantListItem[]> {
  return all<ParticipantListItem>(
    `SELECT p.*, t.team_name, t.team_code, e.name AS event_name, e.slug AS event_slug
     FROM participants p
     JOIN teams t ON t.id = p.team_id
     JOIN events e ON e.id = t.event_id
     ORDER BY p.id DESC`,
  );
}

/* ----------------------------------------------------------------- scores -- */

export interface ScoreListItem {
  team_id: number;
  event_id: number;
  team_name: string;
  team_code: string;
  event_name: string;
  event_slug: string;
  score: number;
  problems_solved: number;
  penalty: number;
  time_seconds: number;
  updated_at: string | null;
}

export async function listScores(eventSlug?: string): Promise<ScoreListItem[]> {
  const rows = await all<ScoreListItem>(
    `SELECT t.id AS team_id, e.id AS event_id, t.team_name, t.team_code,
            e.name AS event_name, e.slug AS event_slug,
            COALESCE(s.score, 0) AS score,
            COALESCE(s.problems_solved, 0) AS problems_solved,
            COALESCE(s.penalty, 0) AS penalty,
            COALESCE(s.time_seconds, 0) AS time_seconds,
            s.updated_at
     FROM teams t
     JOIN events e ON e.id = t.event_id
     LEFT JOIN scores s ON s.team_id = t.id AND s.event_id = e.id
     ORDER BY e.part_number ASC, COALESCE(s.score, 0) DESC, t.team_name ASC`,
  );
  return eventSlug ? rows.filter((row) => row.event_slug === eventSlug) : rows;
}

/** Upsert — the unique (team_id, event_id) index makes this a single statement. */
export function upsertScore(input: {
  teamId: number;
  eventId: number;
  score: number;
  problemsSolved: number;
  penalty: number;
  timeSeconds: number;
}): Promise<RunResult> {
  return run(
    `INSERT INTO scores (team_id, event_id, score, problems_solved, penalty, time_seconds, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, now_iso())
     ON CONFLICT (team_id, event_id) DO UPDATE SET
       score = excluded.score,
       problems_solved = excluded.problems_solved,
       penalty = excluded.penalty,
       time_seconds = excluded.time_seconds,
       updated_at = now_iso()`,
    input.teamId,
    input.eventId,
    input.score,
    input.problemsSolved,
    input.penalty,
    input.timeSeconds,
  );
}

/* ------------------------------------------------- shortlists and results -- */

function readPublicShortlists(): Promise<ShortlistRow[]> {
  return all<ShortlistRow>(SQL.PUBLIC_SHORTLISTS);
}

export function listAllShortlists(): Promise<ShortlistRow[]> {
  return all<ShortlistRow>(
    `SELECT sl.*, t.team_name, t.team_code, e.name AS event_name, e.slug AS event_slug, e.part_number
     FROM shortlists sl
     JOIN teams t ON t.id = sl.team_id
     JOIN events e ON e.id = sl.event_id
     ORDER BY e.part_number ASC, COALESCE(sl.rank, 9999) ASC`,
  );
}

function readPublicResults(): Promise<ResultRow[]> {
  return all<ResultRow>(SQL.PUBLIC_RESULTS);
}

export function listAllResults(): Promise<ResultRow[]> {
  return all<ResultRow>(
    `SELECT r.*, t.team_name, t.team_code, e.name AS event_name, e.slug AS event_slug, e.part_number
     FROM results r
     JOIN teams t ON t.id = r.team_id
     LEFT JOIN events e ON e.id = r.event_id
     ORDER BY COALESCE(e.part_number, 0) ASC, r.position ASC`,
  );
}

/* ------------------------------------------- prizes, faqs, rules, timeline -- */

const readPublicPrizes = (): Promise<PrizeRow[]> => all<PrizeRow>(SQL.PUBLIC_PRIZES);
export const listAllPrizes = (): Promise<PrizeRow[]> =>
  all<PrizeRow>(
    `SELECT p.*, e.name AS event_name, e.slug AS event_slug, e.part_number
     FROM prizes p LEFT JOIN events e ON e.id = p.event_id
     ORDER BY p.sort_order ASC, p.id ASC`,
  );

const readPublicFaqs = (): Promise<FaqRow[]> => all<FaqRow>(SQL.PUBLIC_FAQS);
export const listAllFaqs = (): Promise<FaqRow[]> =>
  all<FaqRow>("SELECT * FROM faqs ORDER BY sort_order ASC, id ASC");

export interface RuleSection {
  id: number;
  section: string;
  title: string;
  items: string[];
}

async function readPublicRules(): Promise<RuleSection[]> {
  const rows = await all<RuleRow>(SQL.PUBLIC_RULES);
  return rows.map((row) => ({
    id: row.id,
    section: row.section,
    title: row.title,
    items: parseJsonArray(row.items),
  }));
}

export const listAllRules = (): Promise<RuleRow[]> =>
  all<RuleRow>("SELECT * FROM rules ORDER BY sort_order ASC, id ASC");

const readPublicTimeline = (): Promise<TimelineRow[]> => all<TimelineRow>(SQL.PUBLIC_TIMELINE);
export const listAllTimeline = (): Promise<TimelineRow[]> =>
  all<TimelineRow>("SELECT * FROM timeline ORDER BY sort_order ASC, id ASC");

/**
 * The next timeline stage that has not started yet — drives the hero countdown.
 * Returns null once everything has begun, so the UI can switch messaging.
 *
 * Filtered and sorted in JS (via the same lenient `parseStamp` the UI uses)
 * rather than with SQLite's forgiving `datetime()` function, since `starts_at`
 * is admin-entered free text and not guaranteed to be a format Postgres's
 * stricter date parser accepts.
 */
async function readNextMilestone(): Promise<{ title: string; startsAt: string } | null> {
  const rows = await all<{ title: string; starts_at: string | null }>(
    `SELECT title, starts_at FROM timeline
     WHERE published = 1 AND starts_at IS NOT NULL AND starts_at <> ''
     ORDER BY starts_at ASC`,
  );

  const now = Date.now();
  let best: { title: string; startsAt: string; when: number } | null = null;

  for (const row of rows) {
    const parsed = parseStamp(row.starts_at);
    if (!parsed || parsed.getTime() <= now) continue;
    if (!best || parsed.getTime() < best.when) {
      best = { title: row.title, startsAt: row.starts_at!, when: parsed.getTime() };
    }
  }

  return best ? { title: best.title, startsAt: best.startsAt } : null;
}

/* ------------------------------------------------------------ admin stats -- */

export interface AdminStats {
  teams: number;
  participants: number;
  activeEvents: number;
  activeProblems: number;
  publishedAnnouncements: number;
  shortlisted: number;
  latestAnnouncement: AnnouncementRow | null;
  registrationsToday: number;
}

export async function getAdminStats(): Promise<AdminStats> {
  const count = async (sql: string): Promise<number> => (await get<{ c: number }>(sql))?.c ?? 0;

  const [
    teams,
    participants,
    activeEvents,
    activeProblems,
    publishedAnnouncements,
    shortlisted,
    latestAnnouncement,
    registrationsToday,
  ] = await Promise.all([
    count("SELECT COUNT(*) AS c FROM teams"),
    count("SELECT COUNT(*) AS c FROM participants"),
    count(
      "SELECT COUNT(*) AS c FROM events WHERE status IN ('registration_open','active','shortlisting')",
    ),
    count("SELECT COUNT(*) AS c FROM problem_statements WHERE published = 1 AND status = 'active'"),
    count("SELECT COUNT(*) AS c FROM announcements WHERE published = 1"),
    count("SELECT COUNT(*) AS c FROM shortlists WHERE status = 'shortlisted'"),
    get<AnnouncementRow>(
      `SELECT * FROM announcements WHERE published = 1
       ORDER BY COALESCE(published_at, created_at) DESC LIMIT 1`,
    ),
    count(
      "SELECT COUNT(*) AS c FROM teams WHERE created_at::date = (now() AT TIME ZONE 'utc')::date",
    ),
  ]);

  return {
    teams,
    participants,
    activeEvents,
    activeProblems,
    publishedAnnouncements,
    shortlisted,
    latestAnnouncement,
    registrationsToday,
  };
}

/* ------------------------------------------------------------- cached reads -- */
/**
 * Public reads go through the Next.js data cache (see src/lib/cache.ts): an
 * admin write busts the matching tag, and the TTL bounds staleness everywhere
 * the bust does not reach. Admin reads above are intentionally left uncached.
 */

export const listPublicEvents = cachedRead(readPublicEvents, ["public-events"], {
  // Registration windows are derived from the settings master switch too.
  tags: [TAG.events, TAG.settings],
  revalidate: TTL.config,
});

export const getPublicEvent = cachedRead(readPublicEvent, ["public-event"], {
  tags: [TAG.events, TAG.settings],
  revalidate: TTL.config,
});

const listAllPublicProblems = cachedRead(readPublicProblems, ["public-problems"], {
  tags: [TAG.problems, TAG.events],
  revalidate: TTL.content,
});

/** Filters the shared cached problem set — no extra query per filter combination. */
export async function listPublicProblems(filters: ProblemFilters = {}): Promise<ProblemRow[]> {
  let rows = await listAllPublicProblems();
  if (filters.event) rows = rows.filter((p) => p.event_slug === filters.event);
  if (filters.category) rows = rows.filter((p) => p.category === filters.category);
  if (filters.difficulty) rows = rows.filter((p) => p.difficulty === filters.difficulty);
  if (filters.status) rows = rows.filter((p) => p.status === filters.status);
  return rows;
}

/** Derived from the same cached set the problem list uses, so it costs no query. */
export async function listProblemCategories(): Promise<string[]> {
  const rows = await listAllPublicProblems();
  return [...new Set(rows.map((r) => r.category))].sort((a, b) => a.localeCompare(b));
}

export const listProblemsForEvent = cachedRead(readProblemsForEvent, ["event-problems"], {
  tags: [TAG.problems, TAG.events],
  revalidate: TTL.content,
});

export const getLeaderboard = cachedRead(readLeaderboard, ["leaderboard"], {
  tags: [TAG.leaderboard, TAG.events],
  revalidate: TTL.leaderboard,
});

export const listLeaderboardScopes = cachedRead(readLeaderboardScopes, ["leaderboard-scopes"], {
  tags: [TAG.events],
  revalidate: TTL.config,
});

export const listPublicAnnouncements = cachedRead(readPublicAnnouncements, ["public-announcements"], {
  tags: [TAG.announcements],
  revalidate: TTL.content,
});

export const listPublicShortlists = cachedRead(readPublicShortlists, ["public-shortlists"], {
  tags: [TAG.shortlists],
  revalidate: TTL.content,
});

export const listPublicResults = cachedRead(readPublicResults, ["public-results"], {
  tags: [TAG.results, TAG.events],
  revalidate: TTL.content,
});

export const listPublicPrizes = cachedRead(readPublicPrizes, ["public-prizes"], {
  tags: [TAG.prizes],
  revalidate: TTL.static,
});

export const listPublicFaqs = cachedRead(readPublicFaqs, ["public-faqs"], {
  tags: [TAG.faqs],
  revalidate: TTL.static,
});

export const listPublicRules = cachedRead(readPublicRules, ["public-rules"], {
  tags: [TAG.rules],
  revalidate: TTL.static,
});

export const listPublicTimeline = cachedRead(readPublicTimeline, ["public-timeline"], {
  tags: [TAG.timeline],
  revalidate: TTL.config,
});

export const getNextMilestone = cachedRead(readNextMilestone, ["next-milestone"], {
  tags: [TAG.timeline],
  revalidate: TTL.config,
});
