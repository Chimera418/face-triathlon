import type { AdminConfig } from "./types";

/**
 * One config per manageable resource. These drive the generic table + form in
 * `ResourceManager`, so every content type gets full CRUD without a bespoke page.
 *
 * Field `name` values match the zod schema keys accepted by
 * `/api/admin/[resource]`; `column` overrides the database column to read when
 * editing (defaults to the snake_case form of `name`).
 */

const PUBLISH_FIELDS = [
  { name: "published", label: "Published", type: "checkbox" as const },
];

const EVENT_STATUS = [
  { value: "draft", label: "Draft" },
  { value: "upcoming", label: "Upcoming" },
  { value: "registration_open", label: "Registration Open" },
  { value: "registration_closed", label: "Registration Closed" },
  { value: "active", label: "Active" },
  { value: "shortlisting", label: "Shortlisting" },
  { value: "completed", label: "Completed" },
];

export const ADMIN_CONFIGS: Record<string, AdminConfig> = {
  events: {
    title: "Events",
    singular: "event",
    description:
      "Controls registration windows, team sizes, scoring model and what the public site is allowed to show.",
    searchKeys: ["name", "slug"],
    columns: [
      { key: "part_number", label: "Part", type: "number" },
      { key: "name", label: "Name" },
      { key: "slug", label: "Slug" },
      { key: "status", label: "Status", type: "badge" },
      { key: "event_date", label: "Date", type: "date" },
      { key: "leaderboard_visible", label: "Board", type: "bool" },
      { key: "problems_visible", label: "Problems", type: "bool" },
      { key: "results_visible", label: "Results", type: "bool" },
    ],
    fields: () => [
      { name: "name", label: "Name", type: "text", required: true },
      { name: "slug", label: "Slug", type: "text", required: true, hint: "lowercase-with-hyphens" },
      { name: "partNumber", label: "Part number", type: "number", required: true, defaultValue: "1" },
      { name: "tagline", label: "Tagline", type: "text", placeholder: "Solve." },
      { name: "description", label: "Short description", type: "textarea", wide: true },
      { name: "longDescription", label: "Full description", type: "textarea", wide: true },
      {
        name: "focusAreas",
        label: "Focus areas",
        type: "lines",
        // The admin events listing returns DTOs, which expose the parsed array
        // under its camelCase name rather than the raw `focus_areas` column.
        column: "focusAreas",
        wide: true,
        hint: "One per line",
      },
      { name: "eventDate", label: "Event date", type: "date" },
      { name: "duration", label: "Duration", type: "text", placeholder: "4 hours" },
      { name: "startTime", label: "Start time", type: "text", placeholder: "10:00" },
      { name: "endTime", label: "End time", type: "text", placeholder: "14:00" },
      { name: "format", label: "Format", type: "text", wide: true },
      { name: "eligibility", label: "Eligibility", type: "text", wide: true },
      { name: "status", label: "Status", type: "select", required: true, options: EVENT_STATUS },
      { name: "registrationOpenAt", label: "Registration opens", type: "datetime" },
      { name: "registrationCloseAt", label: "Registration closes", type: "datetime" },
      { name: "teamSizeMin", label: "Min team size", type: "number", required: true, defaultValue: "1" },
      { name: "teamSizeMax", label: "Max team size", type: "number", required: true, defaultValue: "4" },
      {
        name: "scoringType",
        label: "Scoring model",
        type: "select",
        required: true,
        options: [
          { value: "points", label: "Points" },
          { value: "icpc", label: "ICPC (solves, then penalty)" },
          { value: "jury", label: "Jury" },
        ],
      },
      { name: "scoringInfo", label: "Scoring notes", type: "textarea", wide: true },
      {
        name: "submissionRequirements",
        label: "Submission requirements",
        type: "textarea",
        wide: true,
      },
      { name: "rules", label: "Round rules", type: "lines", column: "ruleList", wide: true, hint: "One per line" },
      { name: "leaderboardVisible", label: "Leaderboard visible", type: "checkbox" },
      { name: "problemsVisible", label: "Problems visible", type: "checkbox" },
      { name: "resultsVisible", label: "Results visible", type: "checkbox" },
    ],
  },

  problems: {
    title: "Problem Statements",
    singular: "problem",
    description:
      "Unpublished problems stay invisible to participants. Attachments are stored outside the public directory.",
    searchKeys: ["title", "problem_code", "category"],
    columns: [
      { key: "problem_code", label: "ID" },
      { key: "title", label: "Title" },
      { key: "event_name", label: "Event" },
      { key: "category", label: "Category" },
      { key: "difficulty", label: "Difficulty", type: "badge" },
      { key: "status", label: "Status", type: "badge" },
      { key: "published", label: "Published", type: "bool" },
      { key: "deadline", label: "Deadline", type: "date" },
    ],
    fields: (context) => [
      { name: "eventId", label: "Event", type: "select", required: true, options: context.events },
      { name: "problemCode", label: "Problem ID", type: "text", required: true, placeholder: "P1-A" },
      { name: "title", label: "Title", type: "text", required: true, wide: true },
      { name: "category", label: "Category", type: "text", required: true },
      {
        name: "difficulty",
        label: "Difficulty",
        type: "select",
        required: true,
        options: [
          { value: "easy", label: "Easy" },
          { value: "medium", label: "Medium" },
          { value: "hard", label: "Hard" },
          { value: "expert", label: "Expert" },
        ],
      },
      { name: "description", label: "Description", type: "textarea", wide: true },
      {
        name: "submissionRequirements",
        label: "Submission requirements",
        type: "textarea",
        wide: true,
      },
      { name: "fileUrl", label: "Attachment", type: "file", wide: true },
      {
        name: "status",
        label: "Status",
        type: "select",
        required: true,
        options: [
          { value: "upcoming", label: "Upcoming" },
          { value: "active", label: "Active" },
          { value: "closed", label: "Closed" },
        ],
      },
      { name: "maxPoints", label: "Max points", type: "number", defaultValue: "100" },
      { name: "releaseDate", label: "Release date", type: "datetime" },
      { name: "deadline", label: "Deadline", type: "datetime" },
      ...PUBLISH_FIELDS,
    ],
  },

  announcements: {
    title: "Announcements",
    singular: "announcement",
    description: "Published announcements appear on the homepage and announcements page immediately.",
    searchKeys: ["title", "content"],
    columns: [
      { key: "title", label: "Title" },
      { key: "category", label: "Category" },
      { key: "published", label: "Published", type: "bool" },
      { key: "pinned", label: "Pinned", type: "bool" },
      { key: "published_at", label: "Published at", type: "date" },
    ],
    fields: () => [
      { name: "title", label: "Title", type: "text", required: true, wide: true },
      { name: "content", label: "Content", type: "textarea", required: true, wide: true },
      {
        name: "category",
        label: "Category",
        type: "select",
        required: true,
        options: [
          { value: "general", label: "General" },
          { value: "registration", label: "Registration" },
          { value: "problem", label: "Problem release" },
          { value: "shortlist", label: "Shortlist" },
          { value: "schedule", label: "Schedule" },
          { value: "result", label: "Result" },
          { value: "important", label: "Important" },
        ],
      },
      { name: "pinned", label: "Pin to top", type: "checkbox" },
      ...PUBLISH_FIELDS,
    ],
  },

  shortlists: {
    title: "Shortlists",
    singular: "shortlist entry",
    description: "Shortlists stay private until published, then appear on the results page.",
    searchKeys: ["team_name", "event_name"],
    columns: [
      { key: "event_name", label: "Event" },
      { key: "team_name", label: "Team" },
      { key: "rank", label: "Rank", type: "number" },
      { key: "status", label: "Status", type: "badge" },
      { key: "published", label: "Published", type: "bool" },
    ],
    fields: (context) => [
      { name: "eventId", label: "Event", type: "select", required: true, options: context.events },
      { name: "teamId", label: "Team", type: "select", required: true, options: context.teams },
      {
        name: "status",
        label: "Status",
        type: "select",
        required: true,
        options: [
          { value: "shortlisted", label: "Shortlisted" },
          { value: "waitlisted", label: "Waitlisted" },
          { value: "rejected", label: "Rejected" },
        ],
      },
      { name: "rank", label: "Rank", type: "number" },
      { name: "notes", label: "Notes", type: "textarea", wide: true },
      ...PUBLISH_FIELDS,
    ],
  },

  results: {
    title: "Results",
    singular: "result",
    description:
      "Published results also need the parent event's “Results visible” switch turned on.",
    searchKeys: ["team_name", "award"],
    columns: [
      { key: "event_name", label: "Event" },
      { key: "position", label: "Position", type: "number" },
      { key: "team_name", label: "Team" },
      { key: "award", label: "Award" },
      { key: "score", label: "Score", type: "number" },
      { key: "published", label: "Published", type: "bool" },
    ],
    fields: (context) => [
      {
        name: "eventId",
        label: "Event",
        type: "select",
        options: [{ value: "", label: "Overall TRIALATHON" }, ...context.events],
      },
      { name: "teamId", label: "Team", type: "select", required: true, options: context.teams },
      { name: "position", label: "Position", type: "number", required: true, defaultValue: "1" },
      { name: "score", label: "Score", type: "number", defaultValue: "0" },
      { name: "award", label: "Award", type: "text", wide: true },
      { name: "description", label: "Description", type: "textarea", wide: true },
      ...PUBLISH_FIELDS,
    ],
  },

  prizes: {
    title: "Prizes",
    singular: "prize",
    description: "Leave the value as text — nothing is assumed about amounts.",
    searchKeys: ["title", "value"],
    columns: [
      { key: "sort_order", label: "#", type: "number" },
      { key: "title", label: "Title" },
      { key: "category", label: "Category" },
      { key: "event_name", label: "Event" },
      { key: "value", label: "Value" },
      { key: "published", label: "Published", type: "bool" },
    ],
    fields: (context) => [
      { name: "title", label: "Title", type: "text", required: true, wide: true },
      { name: "subtitle", label: "Subtitle", type: "text" },
      {
        name: "category",
        label: "Category",
        type: "select",
        required: true,
        options: [
          { value: "overall", label: "Overall champion" },
          { value: "part", label: "Part winner" },
          { value: "special", label: "Special award" },
          { value: "certificate", label: "Certificate" },
        ],
      },
      {
        name: "eventId",
        label: "Event",
        type: "select",
        options: [{ value: "", label: "Not tied to one part" }, ...context.events],
      },
      { name: "value", label: "Value", type: "text", placeholder: "To be announced" },
      { name: "description", label: "Description", type: "textarea", wide: true },
      { name: "sortOrder", label: "Sort order", type: "number", defaultValue: "0" },
      ...PUBLISH_FIELDS,
    ],
  },

  faqs: {
    title: "FAQ",
    singular: "question",
    searchKeys: ["question", "answer"],
    columns: [
      { key: "sort_order", label: "#", type: "number" },
      { key: "question", label: "Question", clamp: true },
      { key: "category", label: "Category" },
      { key: "published", label: "Published", type: "bool" },
    ],
    fields: () => [
      { name: "question", label: "Question", type: "text", required: true, wide: true },
      { name: "answer", label: "Answer", type: "textarea", required: true, wide: true },
      { name: "category", label: "Category", type: "text" },
      { name: "sortOrder", label: "Sort order", type: "number", defaultValue: "0" },
      ...PUBLISH_FIELDS,
    ],
  },

  rules: {
    title: "Rules",
    singular: "rule section",
    description: "Each section renders as one accordion panel on the public rules page.",
    searchKeys: ["title", "section"],
    columns: [
      { key: "sort_order", label: "#", type: "number" },
      { key: "title", label: "Title" },
      { key: "section", label: "Anchor" },
      { key: "published", label: "Published", type: "bool" },
    ],
    fields: () => [
      { name: "title", label: "Title", type: "text", required: true },
      {
        name: "section",
        label: "Anchor id",
        type: "text",
        required: true,
        hint: "Used for the #link on the rules page",
      },
      {
        name: "items",
        label: "Rules",
        type: "lines",
        wide: true,
        hint: "One rule per line",
      },
      { name: "sortOrder", label: "Sort order", type: "number", defaultValue: "0" },
      ...PUBLISH_FIELDS,
    ],
  },

  timeline: {
    title: "Timeline",
    singular: "stage",
    description:
      "The earliest future “starts at” drives the homepage countdown, so keep these accurate.",
    searchKeys: ["title"],
    columns: [
      { key: "sort_order", label: "#", type: "number" },
      { key: "title", label: "Stage" },
      { key: "date_label", label: "Date label" },
      { key: "status", label: "Status", type: "badge" },
      { key: "published", label: "Published", type: "bool" },
    ],
    fields: (context) => [
      { name: "title", label: "Title", type: "text", required: true, wide: true },
      { name: "description", label: "Description", type: "textarea", wide: true },
      {
        name: "startsAt",
        label: "Starts at",
        type: "datetime",
        hint: "Drives the countdown when it is the next future stage",
      },
      { name: "dateLabel", label: "Date label", type: "text", placeholder: "16 August 2026" },
      {
        name: "status",
        label: "Status",
        type: "select",
        required: true,
        options: [
          { value: "completed", label: "Completed" },
          { value: "active", label: "In progress" },
          { value: "upcoming", label: "Upcoming" },
        ],
      },
      {
        name: "eventId",
        label: "Linked event",
        type: "select",
        options: [{ value: "", label: "Not linked" }, ...context.events],
      },
      { name: "sortOrder", label: "Sort order", type: "number", defaultValue: "0" },
      ...PUBLISH_FIELDS,
    ],
  },
};
