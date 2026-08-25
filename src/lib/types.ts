/** Shared row/DTO types. Database rows use snake_case exactly as SQLite returns them. */

export type EventStatus =
  | "draft"
  | "upcoming"
  | "registration_open"
  | "registration_closed"
  | "active"
  | "shortlisting"
  | "completed";

export type TeamStatus =
  | "registered"
  | "confirmed"
  | "shortlisted"
  | "eliminated"
  | "withdrawn"
  | "disqualified";

export type Difficulty = "easy" | "medium" | "hard" | "expert";
export type ProblemStatus = "upcoming" | "active" | "closed";
export type ScoringType = "points" | "icpc" | "jury";
export type TimelineStatus = "completed" | "active" | "upcoming";
export type AnnouncementCategory =
  | "general"
  | "registration"
  | "problem"
  | "shortlist"
  | "schedule"
  | "result"
  | "important";

export interface EventRow {
  id: number;
  name: string;
  slug: string;
  part_number: number;
  tagline: string;
  description: string;
  long_description: string;
  focus_areas: string;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  duration: string;
  format: string;
  eligibility: string;
  status: EventStatus;
  registration_open_at: string | null;
  registration_close_at: string | null;
  team_size_min: number;
  team_size_max: number;
  scoring_type: ScoringType;
  scoring_info: string;
  submission_requirements: string;
  rules: string;
  leaderboard_visible: number;
  results_visible: number;
  problems_visible: number;
  created_at: string;
  updated_at: string;
}

/** Event with JSON columns parsed and registration state resolved. */
export interface EventDto extends Omit<EventRow, "focus_areas" | "rules"> {
  focusAreas: string[];
  ruleList: string[];
  registrationOpen: boolean;
}

export interface TeamRow {
  id: number;
  team_name: string;
  registration_id: string;
  team_code: string;
  event_id: number;
  status: TeamStatus;
  notes: string;
  created_at: string;
}

export interface ParticipantRow {
  id: number;
  team_id: number;
  name: string;
  college: string;
  email: string;
  phone: string;
  is_leader: number;
}

export interface ProblemRow {
  id: number;
  event_id: number;
  problem_code: string;
  title: string;
  category: string;
  difficulty: Difficulty;
  description: string;
  submission_requirements: string;
  file_url: string | null;
  file_name: string | null;
  status: ProblemStatus;
  published: number;
  release_date: string | null;
  deadline: string | null;
  max_points: number;
  created_at: string;
  updated_at: string;
  event_slug?: string;
  event_name?: string;
  event_part?: number;
}

export interface ScoreRow {
  id: number;
  team_id: number;
  event_id: number;
  score: number;
  problems_solved: number;
  penalty: number;
  time_seconds: number;
  updated_at: string;
}

export interface AnnouncementRow {
  id: number;
  title: string;
  content: string;
  category: AnnouncementCategory;
  published: number;
  pinned: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TimelineRow {
  id: number;
  event_id: number | null;
  title: string;
  description: string;
  starts_at: string | null;
  date_label: string;
  status: TimelineStatus;
  sort_order: number;
  published: number;
  created_at: string;
}

export interface PrizeRow {
  id: number;
  event_id: number | null;
  title: string;
  subtitle: string;
  description: string;
  value: string;
  category: "overall" | "part" | "special" | "certificate";
  sort_order: number;
  published: number;
  created_at: string;
  event_name?: string | null;
  event_slug?: string | null;
  part_number?: number | null;
}

export interface FaqRow {
  id: number;
  question: string;
  answer: string;
  category: string;
  sort_order?: number;
  published?: number;
}

export interface RuleRow {
  id: number;
  section: string;
  title: string;
  items: string;
  sort_order?: number;
  published?: number;
}

export interface ShortlistRow {
  id: number;
  event_id: number;
  team_id: number;
  status: "shortlisted" | "waitlisted" | "rejected";
  rank: number | null;
  notes: string;
  published: number;
  created_at: string;
  team_name?: string;
  team_code?: string;
  event_name?: string;
  event_slug?: string;
  part_number?: number;
}

export interface ResultRow {
  id: number;
  event_id: number | null;
  team_id: number;
  position: number;
  score: number;
  award: string;
  description: string;
  published: number;
  created_at: string;
  team_name?: string;
  team_code?: string;
  event_name?: string | null;
  event_slug?: string | null;
  part_number?: number | null;
}

/** A single leaderboard line as sent to the browser. */
export interface LeaderboardEntry {
  rank: number;
  teamId: number;
  teamName: string;
  teamCode: string;
  score: number;
  problemsSolved: number;
  penalty: number;
  timeSeconds: number;
  updatedAt: string | null;
}

export interface LeaderboardPayload {
  scope: string;
  eventName: string;
  scoringType: ScoringType;
  entries: LeaderboardEntry[];
  /** Server timestamp of the response, used for "last updated" display. */
  generatedAt: string;
  /** Newest score mutation included in this payload. */
  lastScoreUpdate: string | null;
}
