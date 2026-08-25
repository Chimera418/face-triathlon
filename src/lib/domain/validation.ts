/**
 * Server-side validation schemas (zod).
 *
 * Every mutating API route parses its body through one of these. The browser
 * runs the same rules for instant feedback, but the server never trusts it.
 *
 * Pure module: only depends on `zod`, so it is directly testable under `node --test`.
 */

import { z } from "zod";

const trimmed = (min: number, max: number, label: string) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

/** Digits after stripping formatting must land between 7 and 15 (ITU E.164). */
export const phoneSchema = z
  .string({ error: "Phone number is required" })
  .trim()
  .min(7, "Phone number is too short")
  .max(20, "Phone number is too long")
  .refine((value) => /^[+]?[\d\s()-]+$/.test(value), {
    message: "Phone number may only contain digits, spaces, +, -, ( and )",
  })
  .refine((value) => {
    const digits = value.replace(/\D/g, "").length;
    return digits >= 7 && digits <= 15;
  }, "Phone number must contain 7 to 15 digits");

export const emailSchema = z
  .string({ error: "Email is required" })
  .trim()
  .toLowerCase()
  .min(1, "Email is required")
  .max(160, "Email is too long")
  .pipe(z.email("Enter a valid email address"));

export const participantSchema = z.object({
  name: trimmed(2, 80, "Full name"),
  college: trimmed(2, 120, "College"),
  email: emailSchema,
  phone: phoneSchema,
});

export type ParticipantInput = z.infer<typeof participantSchema>;

/**
 * Shape-level registration rules. Team-size bounds are event-specific and are
 * checked separately by `checkTeamSize` once the event has been loaded.
 */
export const registrationSchema = z.object({
  teamName: trimmed(3, 60, "Team name").refine(
    (value) => /^[\w][\w .'&-]*$/u.test(value),
    "Team name may only contain letters, numbers, spaces and . ' & -",
  ),
  eventSlug: trimmed(1, 80, "Event"),
  members: z
    .array(participantSchema)
    .min(1, "At least one team member is required")
    .max(10, "A team cannot exceed 10 members")
    .refine((members) => {
      const emails = members.map((m) => m.email);
      return new Set(emails).size === emails.length;
    }, "Each team member must have a different email address"),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;

export interface TeamSizeBounds {
  teamSizeMin: number;
  teamSizeMax: number;
}

/**
 * Validates member count against the event's configured bounds.
 * Returns an error message, or null when the size is acceptable.
 */
export function checkTeamSize(memberCount: number, bounds: TeamSizeBounds): string | null {
  if (memberCount < bounds.teamSizeMin) {
    return bounds.teamSizeMin === bounds.teamSizeMax
      ? `This event requires exactly ${bounds.teamSizeMin} member(s)`
      : `This event requires at least ${bounds.teamSizeMin} member(s)`;
  }
  if (memberCount > bounds.teamSizeMax) {
    return bounds.teamSizeMin === bounds.teamSizeMax
      ? `This event requires exactly ${bounds.teamSizeMax} member(s)`
      : `This event allows at most ${bounds.teamSizeMax} member(s)`;
  }
  return null;
}

/* ------------------------------------------------------------------ admin -- */

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(200),
});

const isoDate = z.string().trim().max(40).optional().nullable();
const boolish = z.union([z.boolean(), z.literal(0), z.literal(1)]).transform((v) => (v ? 1 : 0));

export const eventSchema = z.object({
  name: trimmed(2, 120, "Name"),
  slug: trimmed(2, 80, "Slug").refine(
    (v) => /^[a-z0-9-]+$/.test(v),
    "Slug may only contain lowercase letters, numbers and hyphens",
  ),
  partNumber: z.coerce.number().int().min(1).max(20),
  tagline: z.string().trim().max(200).default(""),
  description: z.string().trim().max(2000).default(""),
  longDescription: z.string().trim().max(8000).default(""),
  focusAreas: z.array(z.string().trim().max(80)).max(12).default([]),
  eventDate: isoDate,
  startTime: z.string().trim().max(10).optional().nullable(),
  endTime: z.string().trim().max(10).optional().nullable(),
  duration: z.string().trim().max(80).default(""),
  format: z.string().trim().max(200).default(""),
  eligibility: z.string().trim().max(500).default(""),
  status: z.enum([
    "draft",
    "upcoming",
    "registration_open",
    "registration_closed",
    "active",
    "shortlisting",
    "completed",
  ]),
  registrationOpenAt: isoDate,
  registrationCloseAt: isoDate,
  teamSizeMin: z.coerce.number().int().min(1).max(10),
  teamSizeMax: z.coerce.number().int().min(1).max(10),
  scoringType: z.enum(["points", "icpc", "jury"]),
  scoringInfo: z.string().trim().max(2000).default(""),
  submissionRequirements: z.string().trim().max(2000).default(""),
  rules: z.array(z.string().trim().max(400)).max(30).default([]),
  leaderboardVisible: boolish,
  resultsVisible: boolish,
  problemsVisible: boolish,
}).refine((e) => e.teamSizeMax >= e.teamSizeMin, {
  message: "Maximum team size must be greater than or equal to the minimum",
  path: ["teamSizeMax"],
});

export const problemSchema = z.object({
  eventId: z.coerce.number().int().positive(),
  problemCode: trimmed(2, 40, "Problem ID").refine(
    (v) => /^[A-Za-z0-9._-]+$/.test(v),
    "Problem ID may only contain letters, numbers and . _ -",
  ),
  title: trimmed(3, 160, "Title"),
  category: trimmed(2, 60, "Category"),
  difficulty: z.enum(["easy", "medium", "hard", "expert"]),
  description: z.string().trim().max(8000).default(""),
  submissionRequirements: z.string().trim().max(2000).default(""),
  fileUrl: z.string().trim().max(500).optional().nullable(),
  fileName: z.string().trim().max(255).optional().nullable(),
  status: z.enum(["upcoming", "active", "closed"]),
  published: boolish,
  releaseDate: isoDate,
  deadline: isoDate,
  maxPoints: z.coerce.number().int().min(0).max(100000).default(100),
});

export const scoreSchema = z.object({
  teamId: z.coerce.number().int().positive(),
  eventId: z.coerce.number().int().positive(),
  score: z.coerce.number().min(-100000).max(1000000),
  problemsSolved: z.coerce.number().int().min(0).max(10000),
  penalty: z.coerce.number().int().min(0).max(1000000),
  timeSeconds: z.coerce.number().int().min(0).max(10000000),
});

export const announcementSchema = z.object({
  title: trimmed(3, 160, "Title"),
  content: trimmed(3, 8000, "Content"),
  category: z.enum([
    "general",
    "registration",
    "problem",
    "shortlist",
    "schedule",
    "result",
    "important",
  ]),
  published: boolish,
  pinned: boolish,
});

export const shortlistSchema = z.object({
  eventId: z.coerce.number().int().positive(),
  teamId: z.coerce.number().int().positive(),
  status: z.enum(["shortlisted", "waitlisted", "rejected"]),
  rank: z.coerce.number().int().min(1).max(10000).optional().nullable(),
  notes: z.string().trim().max(1000).default(""),
  published: boolish,
});

export const resultSchema = z.object({
  eventId: z.coerce.number().int().positive().optional().nullable(),
  teamId: z.coerce.number().int().positive(),
  position: z.coerce.number().int().min(1).max(1000),
  score: z.coerce.number().min(0).max(1000000).default(0),
  award: z.string().trim().max(160).default(""),
  description: z.string().trim().max(1000).default(""),
  published: boolish,
});

export const prizeSchema = z.object({
  eventId: z.coerce.number().int().positive().optional().nullable(),
  title: trimmed(2, 120, "Title"),
  subtitle: z.string().trim().max(160).default(""),
  description: z.string().trim().max(1000).default(""),
  value: z.string().trim().max(80).default(""),
  category: z.enum(["overall", "part", "special", "certificate"]),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
  published: boolish,
});

export const faqSchema = z.object({
  question: trimmed(5, 300, "Question"),
  answer: trimmed(5, 4000, "Answer"),
  category: z.string().trim().max(60).default("general"),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
  published: boolish,
});

export const ruleSchema = z.object({
  section: trimmed(2, 80, "Section"),
  title: trimmed(2, 160, "Title"),
  items: z.array(z.string().trim().min(1).max(600)).max(40).default([]),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
  published: boolish,
});

export const timelineSchema = z.object({
  eventId: z.coerce.number().int().positive().optional().nullable(),
  title: trimmed(2, 160, "Title"),
  description: z.string().trim().max(1000).default(""),
  startsAt: isoDate,
  dateLabel: z.string().trim().max(80).default(""),
  status: z.enum(["completed", "active", "upcoming"]),
  sortOrder: z.coerce.number().int().min(0).max(1000).default(0),
  published: boolish,
});

export const teamStatusSchema = z.object({
  status: z.enum([
    "registered",
    "confirmed",
    "shortlisted",
    "eliminated",
    "withdrawn",
    "disqualified",
  ]),
  notes: z.string().trim().max(1000).optional(),
});

export const settingsSchema = z.object({
  entries: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(80),
        value: z.string().max(2000),
      }),
    )
    .max(100),
});

/** Flattens a zod error into `{ fieldPath: message }` for form display. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join(".") || "_";
    if (!(path in out)) out[path] = issue.message;
  }
  return out;
}
