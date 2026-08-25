# TRIALATHON

A full-stack website and admin dashboard for **TRIALATHON**, a three-part technical
competition run by FACE Club:

1. **Part 1 — Coding Competition** (ICPC-style scoring)
2. **Part 2 — Cybersecurity Hackathon** (CTF flag points)
3. **Part 3 — Let's Build Something** (jury scoring)

The public site is entirely data-driven: events, problem statements, the live
leaderboard, announcements, timeline, prizes, rules, FAQ, shortlists and results
all come from the database and are managed from `/admin`. Nothing dynamic is
hardcoded in a component.

---

## Quick start

```bash
npm install
npm run db:seed
npm run dev
```

Open <http://localhost:3000>. The admin dashboard is at
<http://localhost:3000/admin>.

`npm run db:seed` creates `data/trialathon.db`, generates `.env.local` with a
random `SESSION_SECRET`, creates the admin account and inserts demo data. No
other setup is required.

### Default admin credentials (local development only)

| | |
|---|---|
| Email | `admin@trialathon.local` |
| Password | `Trialathon@2026` |

Change these before deploying anywhere real — see [Going live](#going-live).

---

## Tech stack

Deliberately lightweight: **102 npm packages total, zero native builds, no ORM,
no component library, no test framework.**

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router) + React 19 | Server components, route handlers, one deployable |
| Language | TypeScript, `strict` + `noUncheckedIndexedAccess` | |
| Styling | Tailwind CSS v4 | Design tokens declared in `@theme`, no config file |
| Components | Hand-built primitives in `src/components/ui.tsx` | shadcn/ui-equivalent polish without the dependency |
| Icons | `lucide-react` | Tree-shaken |
| Validation | `zod` | One schema shared by browser and server |
| Database | **`node:sqlite`** (Node 24 built-in) | No native compile, no ORM, no DB server |
| Auth | scrypt + HMAC-signed HttpOnly cookie (`node:crypto`) | No auth dependency |
| Tests | `node --test` | Built in |

> **Why SQLite instead of Postgres/Supabase?** The brief asked for a lightweight
> build. A campus event has hundreds of teams, not millions, and this app runs as
> a single Node process — so an embedded database removes an entire service, its
> credentials and its network hop. Every query is written in plain parameterised
> SQL, so moving to Postgres later means swapping `src/lib/db.ts` and the
> `db/schema.sql` dialect, not rewriting features. See
> [Swapping in Postgres](#swapping-in-postgres).

**Requires Node 22.5+ (24 recommended).** `node:sqlite` and TypeScript
type-stripping (used by the seed script and tests) both need a recent Node.

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Dev server on :3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Run the test suite |
| `npm run db:seed` | Apply schema, create admin, insert demo data if empty |
| `npm run db:reset` | Wipe every table and reseed from scratch |

---

## Environment variables

Copy `.env.example` to `.env.local`, or let `npm run db:seed` generate it.

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `SESSION_SECRET` | **yes** | — | Signs admin session cookies. 32+ chars. The app refuses to authenticate without it. |
| `DATABASE_PATH` | no | `data/trialathon.db` | SQLite file location |
| `UPLOAD_DIR` | no | `data/uploads` | Problem-statement uploads. Kept outside `public/`. |
| `NEXT_PUBLIC_SITE_URL` | no | `http://localhost:3000` | Open Graph, `sitemap.xml`, `robots.txt` |
| `SEED_ADMIN_NAME` / `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | no | see table above | Used only when the seed creates the first admin |

No secret is ever exposed to the browser. Only `NEXT_PUBLIC_*` reaches the client
bundle, and the database and upload directories are server-only
(`src/lib/db.ts` and friends import `server-only`).

---

## Database

`db/schema.sql` is the single source of truth. Every statement is
`CREATE ... IF NOT EXISTS`, and it is applied automatically on first connection,
so there is no migration step for a fresh checkout.

**14 tables, 24 indexes.**

| Table | Purpose | Notable constraints |
|---|---|---|
| `admins` | Dashboard accounts | unique lowercased email; scrypt hashes only |
| `events` | The three parts | unique `slug`, unique `part_number`; per-event visibility switches |
| `teams` | One row per team **per event** | unique `registration_id`, `team_code`; unique team name per event (case-insensitive) |
| `participants` | Team members | one email per team (case-insensitive) |
| `problem_statements` | Problems + attachments | unique `problem_code`; `published` gate |
| `scores` | One row per (team, event) | unique `(team_id, event_id)` — makes the upsert atomic |
| `announcements` | Notices | `published` gate, `pinned` ordering |
| `shortlists` | Progression between parts | unique `(event_id, team_id)`, `published` gate |
| `results` | Final placings | `event_id NULL` = overall result |
| `prizes`, `faqs`, `rules`, `timeline` | Editable content | `published` gate, `sort_order` |
| `settings` | Central key/value config | Unknown keys are rejected on write |

Relationships cascade: deleting a team removes its participants, scores,
shortlist entries and results. Status/enum columns are enforced with `CHECK`
constraints, so invalid states are rejected by the database itself, not just the
application.

### Ranking is derived, never stored

There is no `rank` column on `scores`. `getLeaderboard()` sorts the score rows
and assigns standard competition ranks (`1, 2, 2, 4`) on every read, using the
event's own scoring model:

- `icpc` — problems solved, then penalty, then time
- `points` / `jury` — score, then solves, then penalty, then time

So an admin edits a score and the public leaderboard reorders itself on its next
poll. Nobody types a rank in by hand, and no code change is involved.

---

## Routes

### Public

| Route | Contents |
|---|---|
| `/` | Hero, live countdown, about, the three parts, released problems, leaderboard preview, timeline, announcements, prizes, FAQ, contact |
| `/events` · `/events/[slug]` | Event cards; per-event detail with rules, scoring, submissions, problems and standings |
| `/problems` | All released problems, filterable by part, category, difficulty and status |
| `/leaderboard` | Live standings; tabs for each part plus Overall |
| `/timeline` · `/rules` · `/announcements` · `/prizes` · `/faq` · `/contact` | Content pages |
| `/results` | Published results and shortlists |
| `/register` | Team registration |
| `/register/[registrationId]` | Confirmation slip (printable, `noindex`) |
| `/sitemap.xml` · `/robots.txt` | Generated, includes every published event |

### Admin (all require a session)

`/admin` dashboard, plus `events`, `problems`, `scores`, `leaderboard`,
`registrations`, `teams`, `participants`, `shortlists`, `results`,
`announcements`, `timeline`, `prizes`, `faqs`, `rules`, `settings`.
`/admin/login` is the only public page under `/admin`.

### API

| Method + path | Auth | Purpose |
|---|---|---|
| `GET /api/events`, `/api/events/[slug]` | public | Published events |
| `GET /api/problems` | public | Released problems (filterable) |
| `GET /api/leaderboard?scope=overall\|<slug>` | public | Ranked standings — polled by the leaderboard |
| `GET /api/announcements` | public | Published announcements |
| `POST /api/registrations` | public | Team registration (rate-limited, origin-checked) |
| `GET /api/registrations` | **admin** | Registration list |
| `POST /api/admin/login` · `POST /api/admin/logout` | public / session | Session cookie |
| `GET\|POST /api/admin/[resource]` · `PUT\|DELETE /api/admin/[resource]/[id]` | **admin** | Generic CRUD for the nine content types |
| `GET\|POST /api/admin/scores` | **admin** | Score upsert — the only way to move the leaderboard |
| `PATCH\|DELETE /api/admin/teams/[id]` | **admin** | Team status / removal |
| `GET\|POST /api/admin/settings` | **admin** | Central configuration |
| `POST /api/admin/uploads` | **admin** | Problem-statement upload |
| `GET /api/files/[name]` | public | Serves uploads as inert attachments |

---

## Architecture notes

### One registry drives all content CRUD

Nine content types (events, problems, announcements, shortlists, results,
prizes, FAQs, rules, timeline) share one pair of route handlers and one React
screen:

- `src/lib/admin/resources.ts` — table, zod schema and column mapping per resource
- `src/components/admin/configs.ts` — table columns and form fields per resource
- `src/components/admin/ResourceManager.tsx` — the generic table + modal form

Adding a manageable entity means adding two config entries, not another page and
another route. The resource name from the URL is only ever used to look up a
registry entry — it never reaches SQL, so table names cannot be injected.

### Central configuration

Site name, tagline, event dates, venue, contact email and community links live
in the `settings` table with defaults in `src/lib/config.ts`, editable at
**Admin → Settings**. Components read `getSiteConfig()` instead of hardcoding.
Social links render only when configured — the site never displays invented URLs.

### Live leaderboard

`src/components/site/Leaderboard.tsx` polls `/api/leaderboard` every 10s,
pauses entirely while the tab is hidden, flashes rows whose score changed,
shows a ticking "last updated", highlights the top three, and collapses to
cards on mobile instead of a squeezed table.

---

## Security

Relevant given Part 2 is a cybersecurity event.

- **Passwords** — scrypt (N=16384) with a per-user salt, compared with
  `timingSafeEqual`. Plaintext is never stored or logged.
- **Sessions** — HMAC-SHA256 signed, HttpOnly, `SameSite=Lax`, `Secure` in
  production, 8-hour expiry. A tampered payload fails signature verification.
- **Authorization** — `middleware.ts` is only a fast redirect for visitors with
  no cookie. The real gate is `requireAdminPage()` in the admin layout and
  `requireAdminApi()` in every `/api/admin/*` handler, both of which verify the
  signature server-side. Knowing an admin URL gets you nothing.
- **Participants cannot change their own scores.** The only write path to
  `scores` is `POST /api/admin/scores`, which requires a session.
- **CSRF** — mutating requests must carry a same-origin `Origin` header.
- **SQL injection** — every value is a bound parameter; no string concatenation.
- **Input validation** — zod on the server for every mutation. Browser
  validation is a convenience only. Registration is re-checked against live
  event state (open window, team size, duplicate name, duplicate person).
- **Rate limiting** — registration is capped per IP (20 / 10 min, sized so a
  shared campus NAT is not blocked); login is capped at 8 failures / 10 min.
  Both are in-memory, which suits a single-process deployment.
- **Uploads** — extension allow-list (`pdf zip txt md csv png jpg jpeg`), 10 MB
  cap, randomised stored names, path confined to the upload directory. Files
  live outside `public/` and are served only via `/api/files/[name]` as
  `Content-Disposition: attachment` with `nosniff`, so nothing executes.
- **Headers** — `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`,
  `Permissions-Policy`; `X-Powered-By` removed.
- **Privacy** — participant contact details are admin-only. A confirmation slip
  is reachable only with its high-entropy registration ID and is `noindex`.

---

## Testing

```bash
npm test
```

**59 tests, no test framework** — Node's built-in runner executes the
TypeScript directly.

| Suite | Covers |
|---|---|
| `tests/ranking.test.ts` | Ordering, tie handling (`1,2,2,4`), ICPC vs points, penalty/time tiebreaks, score updates reordering, overall aggregation, determinism, empty input |
| `tests/validation.test.ts` | Valid registration, invalid email, missing fields, phone rules, duplicate emails, team-size bounds |
| `tests/auth.test.ts` | Password hash/verify, unique salts, malformed hashes, strength rules, session round-trip, **forged-payload rejection**, expiry, unknown role, missing secret |
| `tests/db.test.ts` | Real schema against a temp DB: unique constraints, cascades, `CHECK` enforcement, and that unpublished announcements/problems/shortlists/results/draft events stay invisible |
| `tests/format.test.ts` | Every stored timestamp shape, fallbacks, relative times |

The visibility tests import the same SQL constants the app uses
(`src/lib/domain/sql.ts`), so they test the shipped queries rather than a copy.

---

## Going live

1. **Replace the demo data.** Everything seeded is marked `DEMO`. Run
   `npm run db:reset` after editing `scripts/seed.mjs`, or edit content in the
   dashboard.
2. **Change the admin password** and delete the default account if you created
   your own.
3. **Set a fresh `SESSION_SECRET`** — do not reuse the generated dev one.
4. **Fill in Admin → Settings**: real contact email, venue, dates and community
   links. The placeholder email uses `example.com` on purpose.
5. **Set `NEXT_PUBLIC_SITE_URL`** to the real domain so Open Graph and the
   sitemap are correct.
6. Serve over HTTPS so the session cookie's `Secure` flag applies.

### Deployment

```bash
npm run build
npm start
```

The app needs a **persistent filesystem** for `data/` (the SQLite file and the
uploads). Good fits: a VPS, Fly.io with a volume, Railway, Render with a disk,
or Docker with `data/` mounted as a volume.

> **Vercel and similar serverless platforms will not work as-is** — their
> filesystem is ephemeral and read-only, so the database and uploads would not
> persist. Deploy to a platform with a real disk, or swap in Postgres first.

Back up by copying `data/trialathon.db` (stop the app or use
`sqlite3 data/trialathon.db ".backup backup.db"` for a hot copy) along with
`data/uploads/`.

### Swapping in Postgres

If the event outgrows SQLite or you need serverless hosting:

1. Port `db/schema.sql` (`INTEGER PRIMARY KEY AUTOINCREMENT` → `SERIAL`/`IDENTITY`,
   `datetime('now')` → `now()`, `INTEGER 0|1` → `BOOLEAN`).
2. Reimplement `all` / `get` / `run` / `transaction` in `src/lib/db.ts` against
   `pg`. They are the only four functions that touch the driver.
3. Adjust the handful of SQLite-specific expressions (`lower(...)` indexes,
   `ON CONFLICT` upserts) in `src/lib/domain/sql.ts` and `src/lib/data.ts`.

Route handlers, validation, ranking and every component stay unchanged.

---

## Project layout

```
db/schema.sql              Single source of truth for the database
scripts/seed.mjs           Bootstrap + demo data (all rows marked DEMO)
tests/                     node --test suites

src/
  app/
    (site)/                Public pages — force-dynamic so admin edits show up
    admin/(dash)/          Protected dashboard
    admin/login/           Outside the auth gate by design
    api/                   Route handlers
  components/
    ui.tsx                 Design-system primitives
    site/                  Public components
    admin/                 Dashboard components
  lib/
    domain/                Pure, dependency-light, directly unit-tested
      ranking.ts             Rank derivation
      validation.ts          zod schemas
      password.ts            scrypt
      session.ts             HMAC tokens
      sql.ts                 Public-visibility queries
      ids.ts, cookies.ts
    db.ts                  node:sqlite access layer
    data.ts                Every read/write the app performs
    auth.ts, api.ts        Guards, CSRF, rate limiting
    config.ts              Central settings
```

`src/lib/domain/*` has no relative imports, which is what lets `node --test` run
those modules directly with no build step.

---

## Assumptions and remaining work

**Assumptions**

- Teams register per part; the `teams` table therefore holds one row per team
  per event. The **Overall** leaderboard groups by team name to combine a
  team's performance across parts.
- Event dates in the seed are illustrative (Aug–Oct 2026) and are configurable
  from Admin → Settings and Admin → Events.
- A registration ID acts as the bearer token for its own confirmation slip. IDs
  are high-entropy and the page is `noindex`, but anyone holding the ID can view
  that team's contact details.
- Prize values read "To be announced" rather than inventing amounts.

**Not built (out of scope, or needs real infrastructure)**

- No participant-facing accounts or submission portal — scores are entered by
  organisers, which is what the brief describes.
- No email delivery: confirmations are shown and printable, not emailed. Adding
  it means one call in `POST /api/registrations`.
- Announcement scheduling stores `published_at` but there is no cron to flip
  drafts live at a future time; publishing is a manual toggle.
- Rate limiting and login throttling are per-process. Behind multiple instances
  they would need a shared store.
- Real-time uses 10s polling rather than WebSockets/SSE, which is the right
  trade for this scale and keeps the dependency count at zero.
