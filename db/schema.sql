-- TRIALATHON schema (SQLite / node:sqlite)
-- Booleans are INTEGER 0|1. Timestamps are ISO-8601 TEXT (UTC).

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------- settings --
-- Central key/value config editable from the admin dashboard (event dates,
-- contact email, social links...). Keeps content out of components.
CREATE TABLE IF NOT EXISTS settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ------------------------------------------------------------------ admins --
CREATE TABLE IF NOT EXISTS admins (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin','superadmin')),
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_admins_email ON admins (lower(email));

-- ------------------------------------------------------------------ events --
CREATE TABLE IF NOT EXISTS events (
  id                       INTEGER PRIMARY KEY AUTOINCREMENT,
  name                     TEXT NOT NULL,
  slug                     TEXT NOT NULL,
  part_number              INTEGER NOT NULL,
  tagline                  TEXT NOT NULL DEFAULT '',
  description              TEXT NOT NULL DEFAULT '',
  long_description         TEXT NOT NULL DEFAULT '',
  focus_areas              TEXT NOT NULL DEFAULT '[]',
  event_date               TEXT,
  start_time               TEXT,
  end_time                 TEXT,
  duration                 TEXT NOT NULL DEFAULT '',
  format                   TEXT NOT NULL DEFAULT '',
  eligibility              TEXT NOT NULL DEFAULT '',
  status                   TEXT NOT NULL DEFAULT 'draft'
                             CHECK (status IN ('draft','upcoming','registration_open',
                                               'registration_closed','active',
                                               'shortlisting','completed')),
  registration_open_at     TEXT,
  registration_close_at    TEXT,
  team_size_min            INTEGER NOT NULL DEFAULT 1 CHECK (team_size_min >= 1),
  team_size_max            INTEGER NOT NULL DEFAULT 4 CHECK (team_size_max >= team_size_min),
  scoring_type             TEXT NOT NULL DEFAULT 'points'
                             CHECK (scoring_type IN ('points','icpc','jury')),
  scoring_info             TEXT NOT NULL DEFAULT '',
  submission_requirements  TEXT NOT NULL DEFAULT '',
  rules                    TEXT NOT NULL DEFAULT '[]',
  leaderboard_visible      INTEGER NOT NULL DEFAULT 1 CHECK (leaderboard_visible IN (0,1)),
  results_visible          INTEGER NOT NULL DEFAULT 0 CHECK (results_visible IN (0,1)),
  problems_visible         INTEGER NOT NULL DEFAULT 1 CHECK (problems_visible IN (0,1)),
  created_at               TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at               TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_events_slug ON events (slug);
CREATE UNIQUE INDEX IF NOT EXISTS idx_events_part ON events (part_number);
CREATE INDEX IF NOT EXISTS idx_events_status ON events (status);

-- ------------------------------------------------------------------- teams --
CREATE TABLE IF NOT EXISTS teams (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  team_name       TEXT NOT NULL,
  registration_id TEXT NOT NULL,
  team_code       TEXT NOT NULL,
  event_id        INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  status          TEXT NOT NULL DEFAULT 'registered'
                    CHECK (status IN ('registered','confirmed','shortlisted',
                                      'eliminated','withdrawn','disqualified')),
  notes           TEXT NOT NULL DEFAULT '',
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_teams_registration_id ON teams (registration_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_teams_code ON teams (team_code);
-- One team name per event (case-insensitive).
CREATE UNIQUE INDEX IF NOT EXISTS idx_teams_event_name ON teams (event_id, lower(team_name));
CREATE INDEX IF NOT EXISTS idx_teams_event_status ON teams (event_id, status);

-- ------------------------------------------------------------ participants --
CREATE TABLE IF NOT EXISTS participants (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  team_id   INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  name      TEXT NOT NULL,
  college   TEXT NOT NULL,
  email     TEXT NOT NULL,
  phone     TEXT NOT NULL,
  is_leader INTEGER NOT NULL DEFAULT 0 CHECK (is_leader IN (0,1))
);
CREATE INDEX IF NOT EXISTS idx_participants_team ON participants (team_id);
CREATE INDEX IF NOT EXISTS idx_participants_email ON participants (lower(email));
-- A person cannot be listed twice in the same team.
CREATE UNIQUE INDEX IF NOT EXISTS idx_participants_team_email ON participants (team_id, lower(email));

-- ------------------------------------------------------ problem statements --
CREATE TABLE IF NOT EXISTS problem_statements (
  id                      INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id                INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  problem_code            TEXT NOT NULL,
  title                   TEXT NOT NULL,
  category                TEXT NOT NULL DEFAULT 'General',
  difficulty              TEXT NOT NULL DEFAULT 'medium'
                            CHECK (difficulty IN ('easy','medium','hard','expert')),
  description             TEXT NOT NULL DEFAULT '',
  submission_requirements TEXT NOT NULL DEFAULT '',
  file_url                TEXT,
  file_name               TEXT,
  status                  TEXT NOT NULL DEFAULT 'upcoming'
                            CHECK (status IN ('upcoming','active','closed')),
  published               INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0,1)),
  release_date            TEXT,
  deadline                TEXT,
  max_points              INTEGER NOT NULL DEFAULT 100,
  created_at              TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at              TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_problems_code ON problem_statements (problem_code);
CREATE INDEX IF NOT EXISTS idx_problems_event ON problem_statements (event_id);
CREATE INDEX IF NOT EXISTS idx_problems_published ON problem_statements (published, status);

-- ------------------------------------------------------------------ scores --
-- One score row per (team, event). Ranking is always derived, never stored.
CREATE TABLE IF NOT EXISTS scores (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  team_id         INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  event_id        INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  score           REAL NOT NULL DEFAULT 0,
  problems_solved INTEGER NOT NULL DEFAULT 0 CHECK (problems_solved >= 0),
  penalty         INTEGER NOT NULL DEFAULT 0 CHECK (penalty >= 0),
  time_seconds    INTEGER NOT NULL DEFAULT 0 CHECK (time_seconds >= 0),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_scores_team_event ON scores (team_id, event_id);
CREATE INDEX IF NOT EXISTS idx_scores_event ON scores (event_id, score DESC);

-- ----------------------------------------------------------- announcements --
CREATE TABLE IF NOT EXISTS announcements (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  title        TEXT NOT NULL,
  content      TEXT NOT NULL,
  category     TEXT NOT NULL DEFAULT 'general'
                 CHECK (category IN ('general','registration','problem','shortlist',
                                     'schedule','result','important')),
  published    INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0,1)),
  pinned       INTEGER NOT NULL DEFAULT 0 CHECK (pinned IN (0,1)),
  published_at TEXT,
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_ann_published ON announcements (published, published_at DESC);

-- -------------------------------------------------------------- shortlists --
CREATE TABLE IF NOT EXISTS shortlists (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id   INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  team_id    INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  status     TEXT NOT NULL DEFAULT 'shortlisted'
               CHECK (status IN ('shortlisted','waitlisted','rejected')),
  rank       INTEGER,
  notes      TEXT NOT NULL DEFAULT '',
  published  INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_shortlist_event_team ON shortlists (event_id, team_id);
CREATE INDEX IF NOT EXISTS idx_shortlist_published ON shortlists (published, event_id);

-- ----------------------------------------------------------------- results --
-- event_id NULL == overall TRIALATHON result.
CREATE TABLE IF NOT EXISTS results (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id    INTEGER REFERENCES events(id) ON DELETE CASCADE,
  team_id     INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  position    INTEGER NOT NULL CHECK (position >= 1),
  score       REAL NOT NULL DEFAULT 0,
  award       TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  published   INTEGER NOT NULL DEFAULT 0 CHECK (published IN (0,1)),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_results_published ON results (published, event_id, position);

-- ------------------------------------------------------------------ prizes --
CREATE TABLE IF NOT EXISTS prizes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id    INTEGER REFERENCES events(id) ON DELETE SET NULL,
  title       TEXT NOT NULL,
  subtitle    TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  value       TEXT NOT NULL DEFAULT '',
  category    TEXT NOT NULL DEFAULT 'special'
                CHECK (category IN ('overall','part','special','certificate')),
  sort_order  INTEGER NOT NULL DEFAULT 0,
  published   INTEGER NOT NULL DEFAULT 1 CHECK (published IN (0,1)),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_prizes_published ON prizes (published, sort_order);

-- -------------------------------------------------------------------- faqs --
CREATE TABLE IF NOT EXISTS faqs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  question   TEXT NOT NULL,
  answer     TEXT NOT NULL,
  category   TEXT NOT NULL DEFAULT 'general',
  sort_order INTEGER NOT NULL DEFAULT 0,
  published  INTEGER NOT NULL DEFAULT 1 CHECK (published IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_faqs_published ON faqs (published, sort_order);

-- ------------------------------------------------------------------- rules --
CREATE TABLE IF NOT EXISTS rules (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  section    TEXT NOT NULL,
  title      TEXT NOT NULL,
  items      TEXT NOT NULL DEFAULT '[]',
  sort_order INTEGER NOT NULL DEFAULT 0,
  published  INTEGER NOT NULL DEFAULT 1 CHECK (published IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_rules_published ON rules (published, sort_order);

-- ---------------------------------------------------------------- timeline --
CREATE TABLE IF NOT EXISTS timeline (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id    INTEGER REFERENCES events(id) ON DELETE SET NULL,
  title       TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  starts_at   TEXT,
  date_label  TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'upcoming'
                CHECK (status IN ('completed','active','upcoming')),
  sort_order  INTEGER NOT NULL DEFAULT 0,
  published   INTEGER NOT NULL DEFAULT 1 CHECK (published IN (0,1)),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_timeline_order ON timeline (published, sort_order);
