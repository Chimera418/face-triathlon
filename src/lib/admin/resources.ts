import "server-only";

import type { ZodType } from "zod";

import type { SqlValue } from "@/lib/db";
import {
  announcementSchema,
  eventSchema,
  faqSchema,
  problemSchema,
  prizeSchema,
  resultSchema,
  ruleSchema,
  shortlistSchema,
  timelineSchema,
} from "@/lib/domain/validation";
import {
  listAllAnnouncements,
  listAllEvents,
  listAllFaqs,
  listAllPrizes,
  listAllProblems,
  listAllResults,
  listAllRules,
  listAllShortlists,
  listAllTimeline,
} from "@/lib/data";

/**
 * One definition per manageable content type.
 *
 * `/api/admin/[resource]` and `/api/admin/[resource]/[id]` are driven entirely
 * by this registry, so adding a manageable entity means adding one entry here
 * rather than another pair of route files.
 */

export interface ResourceDef {
  /** Physical table name. Never taken from user input — looked up by key. */
  table: string;
  schema: ZodType<never>;
  /** Maps validated input to database columns. */
  toColumns: (input: never) => Record<string, SqlValue>;
  list: () => Promise<unknown[]>;
  /** Columns bumped to the current timestamp on write. */
  touch?: string[];
}

const bool = (value: unknown): number => (value ? 1 : 0);
const json = (value: unknown): string => JSON.stringify(value ?? []);
const nullable = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text.length === 0 ? null : text;
};

type Def<T> = {
  table: string;
  schema: ZodType<T>;
  toColumns: (input: T) => Record<string, SqlValue>;
  list: () => Promise<unknown[]>;
  touch?: string[];
};

function define<T>(def: Def<T>): ResourceDef {
  return def as unknown as ResourceDef;
}

export const RESOURCES: Record<string, ResourceDef> = {
  events: define({
    table: "events",
    schema: eventSchema,
    list: listAllEvents,
    touch: ["updated_at"],
    toColumns: (input) => ({
      name: input.name,
      slug: input.slug,
      part_number: input.partNumber,
      tagline: input.tagline,
      description: input.description,
      long_description: input.longDescription,
      focus_areas: json(input.focusAreas),
      event_date: nullable(input.eventDate),
      start_time: nullable(input.startTime),
      end_time: nullable(input.endTime),
      duration: input.duration,
      format: input.format,
      eligibility: input.eligibility,
      status: input.status,
      registration_open_at: nullable(input.registrationOpenAt),
      registration_close_at: nullable(input.registrationCloseAt),
      team_size_min: input.teamSizeMin,
      team_size_max: input.teamSizeMax,
      scoring_type: input.scoringType,
      scoring_info: input.scoringInfo,
      submission_requirements: input.submissionRequirements,
      rules: json(input.rules),
      leaderboard_visible: bool(input.leaderboardVisible),
      results_visible: bool(input.resultsVisible),
      problems_visible: bool(input.problemsVisible),
    }),
  }),

  problems: define({
    table: "problem_statements",
    schema: problemSchema,
    list: listAllProblems,
    touch: ["updated_at"],
    toColumns: (input) => ({
      event_id: input.eventId,
      problem_code: input.problemCode,
      title: input.title,
      category: input.category,
      difficulty: input.difficulty,
      description: input.description,
      submission_requirements: input.submissionRequirements,
      file_url: nullable(input.fileUrl),
      file_name: nullable(input.fileName),
      status: input.status,
      published: bool(input.published),
      release_date: nullable(input.releaseDate),
      deadline: nullable(input.deadline),
      max_points: input.maxPoints,
    }),
  }),

  announcements: define({
    table: "announcements",
    schema: announcementSchema,
    list: listAllAnnouncements,
    touch: ["updated_at"],
    toColumns: (input) => ({
      title: input.title,
      content: input.content,
      category: input.category,
      published: bool(input.published),
      pinned: bool(input.pinned),
      // Stamp the publish time the moment it goes live; clear it when withdrawn.
      published_at: input.published ? new Date().toISOString() : null,
    }),
  }),

  shortlists: define({
    table: "shortlists",
    schema: shortlistSchema,
    list: listAllShortlists,
    toColumns: (input) => ({
      event_id: input.eventId,
      team_id: input.teamId,
      status: input.status,
      rank: input.rank ?? null,
      notes: input.notes,
      published: bool(input.published),
    }),
  }),

  results: define({
    table: "results",
    schema: resultSchema,
    list: listAllResults,
    toColumns: (input) => ({
      event_id: input.eventId ?? null,
      team_id: input.teamId,
      position: input.position,
      score: input.score,
      award: input.award,
      description: input.description,
      published: bool(input.published),
    }),
  }),

  prizes: define({
    table: "prizes",
    schema: prizeSchema,
    list: listAllPrizes,
    toColumns: (input) => ({
      event_id: input.eventId ?? null,
      title: input.title,
      subtitle: input.subtitle,
      description: input.description,
      value: input.value,
      category: input.category,
      sort_order: input.sortOrder,
      published: bool(input.published),
    }),
  }),

  faqs: define({
    table: "faqs",
    schema: faqSchema,
    list: listAllFaqs,
    toColumns: (input) => ({
      question: input.question,
      answer: input.answer,
      category: input.category,
      sort_order: input.sortOrder,
      published: bool(input.published),
    }),
  }),

  rules: define({
    table: "rules",
    schema: ruleSchema,
    list: listAllRules,
    toColumns: (input) => ({
      section: input.section,
      title: input.title,
      items: json(input.items),
      sort_order: input.sortOrder,
      published: bool(input.published),
    }),
  }),

  timeline: define({
    table: "timeline",
    schema: timelineSchema,
    list: listAllTimeline,
    toColumns: (input) => ({
      event_id: input.eventId ?? null,
      title: input.title,
      description: input.description,
      starts_at: nullable(input.startsAt),
      date_label: input.dateLabel,
      status: input.status,
      sort_order: input.sortOrder,
      published: bool(input.published),
    }),
  }),
};

export function getResource(name: string): ResourceDef | null {
  return Object.prototype.hasOwnProperty.call(RESOURCES, name) ? RESOURCES[name]! : null;
}
