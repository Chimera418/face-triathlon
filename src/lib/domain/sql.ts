/**
 * Public-visibility SQL.
 *
 * These are the exact statements the public site uses. They live in a pure leaf
 * module so the test suite can run them against a temp database and prove that
 * unpublished content really is invisible — rather than testing a copy.
 *
 * Every statement is parameterised; no value is ever concatenated into SQL.
 */

/** Events are hidden from the public site while in `draft`. */
export const PUBLIC_EVENTS = `
  SELECT * FROM events
  WHERE status <> 'draft'
  ORDER BY part_number ASC
`;

export const PUBLIC_EVENT_BY_SLUG = `
  SELECT * FROM events
  WHERE slug = ? AND status <> 'draft'
`;

/** Pinned first, then newest. Drafts (published = 0) never appear. */
export const PUBLIC_ANNOUNCEMENTS = `
  SELECT id, title, content, category, pinned, published_at, created_at
  FROM announcements
  WHERE published = 1
  ORDER BY pinned DESC, COALESCE(published_at, created_at) DESC, id DESC
`;

/**
 * A problem is public only when it is published AND its event has problem
 * visibility switched on AND the event itself is not a draft.
 */
export const PUBLIC_PROBLEMS = `
  SELECT p.*, e.slug AS event_slug, e.name AS event_name, e.part_number AS event_part
  FROM problem_statements p
  JOIN events e ON e.id = p.event_id
  WHERE p.published = 1 AND e.problems_visible = 1 AND e.status <> 'draft'
  ORDER BY e.part_number ASC, p.problem_code ASC
`;

/**
 * Leaderboard rows for one event. Withdrawn/disqualified teams are excluded,
 * and the event must have its leaderboard switched on.
 */
export const PUBLIC_LEADERBOARD_BY_EVENT = `
  SELECT
    t.id            AS team_id,
    t.team_name     AS team_name,
    t.team_code     AS team_code,
    e.slug          AS event_slug,
    e.scoring_type  AS scoring_type,
    s.score         AS score,
    s.problems_solved AS problems_solved,
    s.penalty       AS penalty,
    s.time_seconds  AS time_seconds,
    s.updated_at    AS updated_at
  FROM scores s
  JOIN teams  t ON t.id = s.team_id
  JOIN events e ON e.id = s.event_id
  WHERE e.slug = ?
    AND e.leaderboard_visible = 1
    AND e.status <> 'draft'
    AND t.status NOT IN ('withdrawn','disqualified')
`;

/** Every visible score row across all parts, for the overall standings. */
export const PUBLIC_LEADERBOARD_OVERALL = `
  SELECT
    t.id            AS team_id,
    t.team_name     AS team_name,
    t.team_code     AS team_code,
    e.slug          AS event_slug,
    s.score         AS score,
    s.problems_solved AS problems_solved,
    s.penalty       AS penalty,
    s.time_seconds  AS time_seconds,
    s.updated_at    AS updated_at
  FROM scores s
  JOIN teams  t ON t.id = s.team_id
  JOIN events e ON e.id = s.event_id
  WHERE e.leaderboard_visible = 1
    AND e.status <> 'draft'
    AND t.status NOT IN ('withdrawn','disqualified')
`;

/** Shortlists appear only once an admin publishes them. */
export const PUBLIC_SHORTLISTS = `
  SELECT sl.id, sl.status, sl.rank, sl.event_id,
         t.team_name, t.team_code,
         e.name AS event_name, e.slug AS event_slug, e.part_number
  FROM shortlists sl
  JOIN teams  t ON t.id = sl.team_id
  JOIN events e ON e.id = sl.event_id
  WHERE sl.published = 1 AND sl.status = 'shortlisted'
  ORDER BY e.part_number ASC, COALESCE(sl.rank, 9999) ASC, t.team_name ASC
`;

/** Results require both the row and the parent event to be released. */
export const PUBLIC_RESULTS = `
  SELECT r.id, r.position, r.score, r.award, r.description, r.event_id,
         t.team_name, t.team_code,
         e.name AS event_name, e.slug AS event_slug, e.part_number
  FROM results r
  JOIN teams t ON t.id = r.team_id
  LEFT JOIN events e ON e.id = r.event_id
  WHERE r.published = 1
    AND (r.event_id IS NULL OR e.results_visible = 1)
  ORDER BY COALESCE(e.part_number, 0) ASC, r.position ASC
`;

export const PUBLIC_PRIZES = `
  SELECT p.*, e.name AS event_name, e.slug AS event_slug, e.part_number
  FROM prizes p
  LEFT JOIN events e ON e.id = p.event_id
  WHERE p.published = 1
  ORDER BY p.sort_order ASC, p.id ASC
`;

export const PUBLIC_FAQS = `
  SELECT id, question, answer, category
  FROM faqs WHERE published = 1
  ORDER BY sort_order ASC, id ASC
`;

export const PUBLIC_RULES = `
  SELECT id, section, title, items
  FROM rules WHERE published = 1
  ORDER BY sort_order ASC, id ASC
`;

export const PUBLIC_TIMELINE = `
  SELECT id, title, description, starts_at, date_label, status, event_id
  FROM timeline WHERE published = 1
  ORDER BY sort_order ASC, id ASC
`;
