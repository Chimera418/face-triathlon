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

The first `npm run db:seed` writes `.env.local` with a generated
`SESSION_SECRET` and then stops, asking you to fill in `DATABASE_URL` (and the
`SUPABASE_*` values, for file uploads) from a Supabase project — see
[Environment variables](#environment-variables). Run it again once those are
set and it applies the schema, creates the admin account and inserts demo data.

### Default admin credentials (local development only)

| | |
|---|---|
| Email | `admin@trialathon.local` |
| Password | `Trialathon@2026` |

Change these before deploying anywhere real — see [Going live](#going-live).

---

## Tech stack

Deliberately lightweight: no ORM, no component library, no test framework.

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router) + React 19 | Server components, route handlers, one deployable |
| Language | TypeScript, `strict` + `noUncheckedIndexedAccess` | |
| Styling | Tailwind CSS v4 | Design tokens declared in `@theme`, no config file |
| Components | Hand-built primitives in `src/components/ui.tsx` | shadcn/ui-equivalent polish without the dependency |
| Icons | `lucide-react` | Tree-shaken |
| Validation | `zod` | One schema shared by browser and server |
| Database | **PostgreSQL via Supabase**, accessed with `postgres` (porsager) | No ORM; plain parameterised SQL; works on serverless hosts |
| File storage | **Supabase Storage** | Problem-statement uploads — a serverless filesystem is read-only, so local disk was never an option |
| Auth | scrypt + HMAC-signed HttpOnly cookie (`node:crypto`) | No auth dependency |
| Tests | `node --test` | Built in |

> **Why Supabase/Postgres and not an embedded file like SQLite?** This project
> targets serverless hosts (Vercel, Netlify), whose functions run on a
> read-only, ephemeral filesystem — a database file or uploaded files written
> to local disk would not survive between requests. A hosted Postgres plus
> object storage sidesteps that entirely, at the cost of a network round trip
> per query instead of an in-process file read. Every query is still plain
> parameterised SQL with no ORM — see [Database](#database).

**Requires Node 22+.** TypeScript type-stripping (used by the seed script and
tests) needs a recent Node; nothing here needs Node 24 specifically anymore.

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

Copy `.env.example` to `.env.local`, or let `npm run db:seed` generate a starter
version of it (with `SESSION_SECRET` already filled in).

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | **yes** | Postgres connection string from Supabase (Project Settings → Database → Connection string → "Transaction" pooler mode, port 6543, for serverless hosts). |
| `SESSION_SECRET` | **yes** | Signs admin session cookies. 32+ chars. The app refuses to authenticate without it. |
| `SUPABASE_URL` | for uploads | From Supabase Project Settings → API. |
| `SUPABASE_SERVICE_ROLE_KEY` | for uploads | Same page. Server-only — never sent to the browser, but treat it as an admin credential. |
| `SUPABASE_STORAGE_BUCKET` | no (default `problem-statements`) | Create this bucket once in the Supabase dashboard (Storage → New bucket); it can be private. |
| `NEXT_PUBLIC_SITE_URL` | no (default `http://localhost:3000`) | Open Graph, `sitemap.xml`, `robots.txt` |
| `SEED_ADMIN_NAME` / `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | no | Used only when the seed creates the first admin |

No secret is ever exposed to the browser. Only `NEXT_PUBLIC_*` reaches the client
bundle; the database client and the Supabase service-role client are server-only
(`src/lib/db.ts` and `src/lib/uploads.ts` import `server-only`).

### Setting up Supabase

1. Create a project at [supabase.com](https://supabase.com) (free tier is fine
   for a campus event).
2. **Database** → Project Settings → Database → Connection string → copy the
   "Transaction" pooler URI → `DATABASE_URL`.
3. **API** → Project Settings → API → copy the Project URL → `SUPABASE_URL`,
   and the `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY`.
4. **Storage** → create a bucket named `problem-statements` (or set
   `SUPABASE_STORAGE_BUCKET` to whatever you name it). It can stay private —
   the app always reads files back through its own `/api/files/[name]` route,
   never a direct Supabase Storage URL.
5. Run `npm run db:seed` — it applies `db/schema.sql` and inserts demo data.

---

## Database

`db/schema.sql` is the single source of truth (PostgreSQL dialect). Every
statement is `CREATE ... IF NOT EXISTS` / `CREATE OR REPLACE`, and `npm run
db:seed` applies it automatically, so there is no separate migration step for
a fresh checkout.

Booleans are stored as `INTEGER 0|1` rather than native `BOOLEAN`, and
timestamps as ISO-8601 `TEXT` (via a `now_iso()` SQL function) rather than
`TIMESTAMPTZ` — both match what the original SQLite version produced, which
is what let the Postgres migration touch the data-access layer without
touching every `row.published === 1` check or date-parsing call across the app.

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

### Caching, and why it is the scalability story

A hosted database turns every query into a network round trip. Without caching,
one homepage load was ~10 of them and every visitor paid the full cost — which
is what made the site feel laggy and what would have taken it down during the
event, when a few hundred students hit it at once.

Public reads therefore go through the Next.js data cache
(`src/lib/cache.ts`), with two independent freshness guarantees:

1. **Tag invalidation** — every admin write calls `revalidateContent()` for the
   tags it affects, so an edit is live immediately, not after a delay.
2. **A short TTL** — 5s for the leaderboard, 30s for event content, 60s for
   config, 300s for rules/FAQ/prizes. This is the guarantee that matters in
   production: on a multi-instance host, a tag busted on the instance that
   handled the write does not reach the others, so the TTL is what bounds
   staleness everywhere else.

Admin reads are deliberately **not** cached — organisers must always see their
own writes, and that traffic is negligible.

On top of that, public API responses carry `s-maxage` so a CDN absorbs the
repetitive traffic. The leaderboard matters most here: every open tab polls it
every 10 seconds, and those requests are identical for every viewer, so the
edge can serve nearly all of them without touching the function or the database.

Measured on a production build against a live Supabase project (single
instance, no CDN in front — so this is the floor, not the ceiling):

| | Before | After |
|---|---|---|
| Homepage, warm | ~2s (best case), 46–82s under concurrent load | **~27ms** |
| Leaderboard API, warm | ~700ms+ | **~5ms** |
| Leaderboard API, 200 concurrent | — | **597 req/s**, p95 309ms |
| Homepage, 50 concurrent | — | 46 req/s, p95 ~1s |
| `/problems` per filter combination | a fresh query each | one shared cache entry |

For scale: 300 students each polling the leaderboard every 10s is ~30 req/s.
The measured 597 req/s is ~20x that, before a CDN takes the bulk of it.

The remaining homepage cost is React server-rendering, not the database — the
bottleneck moved off Postgres entirely.

### Async data layer, real transactions

Every function in `src/lib/data.ts` is `async` — Postgres is a network hop,
unlike the embedded SQLite file this project started with. Multi-statement
writes (team + participants + score on registration; the settings bulk
upsert) run inside a real Postgres transaction via `transaction()` in
`src/lib/db.ts`, which uses `sql.begin()` under the hood and Node's
`AsyncLocalStorage` to make the active transaction implicitly available to
every nested `all/get/run` call — call sites read exactly as they would
outside a transaction, they just gained `await`.

`getSiteConfig()` / `getSettingsMap()` are wrapped in React's `cache()`, since
several places on one page read the config and each call would otherwise be
its own round trip; `cache()` dedupes those into a single query per request.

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
  Both are in-memory per function instance, which is a real limit on
  serverless hosts (each cold-started instance starts its own empty counter) —
  fine for a campus event's traffic, but not a substitute for a shared store
  (e.g. Redis) if abuse resistance matters more than that.
- **Uploads** — extension allow-list (`pdf zip txt md csv png jpg jpeg`), 10 MB
  cap, randomised stored object names. Files live in Supabase Storage (a
  private bucket, accessed with the service-role key — never the browser) and
  are served only via `/api/files/[name]` as `Content-Disposition: attachment`
  with `nosniff`, so nothing executes and the bucket's internal structure is
  never exposed directly.
- **Headers** — `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`,
  `Permissions-Policy`; `X-Powered-By` removed.
- **Privacy** — participant contact details are admin-only. A confirmation slip
  is reachable only with its high-entropy registration ID and is `noindex`.

---

## Testing

```bash
npm test
```

**No test framework** — Node's built-in runner executes the TypeScript directly.

| Suite | Covers |
|---|---|
| `tests/ranking.test.ts` | Ordering, tie handling (`1,2,2,4`), ICPC vs points, penalty/time tiebreaks, score updates reordering, overall aggregation, determinism, empty input |
| `tests/validation.test.ts` | Valid registration, invalid email, missing fields, phone rules, duplicate emails, team-size bounds |
| `tests/auth.test.ts` | Password hash/verify, unique salts, malformed hashes, strength rules, session round-trip, **forged-payload rejection**, expiry, unknown role, missing secret |
| `tests/db.test.ts` | Real schema against a live Postgres: unique constraints, cascades, `CHECK` enforcement, and that unpublished announcements/problems/shortlists/results/draft events stay invisible |
| `tests/format.test.ts` | Every stored timestamp shape, fallbacks, relative times |

The visibility tests import the same SQL constants the app uses
(`src/lib/domain/sql.ts`), so they test the shipped queries rather than a copy.

`tests/db.test.ts` needs a real Postgres connection — there is no in-memory
equivalent for Postgres the way `node:sqlite` provided for the original SQLite
version. Set `TEST_DATABASE_URL` (falls back to `DATABASE_URL`) and it runs;
otherwise it is skipped, not failed, so `npm test` still passes with no
database configured. It is safe to point at a live database, including your
Supabase dev project: every test runs inside a transaction that is always
rolled back, so nothing a test writes is ever actually committed.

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
6. Serve over HTTPS so the session cookie's `Secure` flag applies (any of the
   hosts below do this for you automatically).

### Deployment

The app has no local filesystem dependency — the database is Supabase
Postgres and problem-statement files are Supabase Storage — so it deploys
cleanly to serverless hosts:

- **Vercel** — connect the repo, add the environment variables from
  [above](#environment-variables) in Project Settings → Environment Variables,
  deploy. Use the Supabase "Transaction" pooler connection string for
  `DATABASE_URL` (Vercel functions are short-lived; a pooled connection avoids
  exhausting Supabase's connection limit).
- **Netlify** — same environment variables, in Site configuration →
  Environment variables. Netlify Functions have the same ephemeral filesystem
  as Vercel, which is exactly why the database and uploads live in Supabase
  rather than on disk.
- **A VPS / Docker / Railway / Render / Fly.io** — also fine; `npm run build`
  then `npm start`, same environment variables. No persistent volume is
  required (though one doesn't hurt) since nothing is written to local disk.

```bash
npm run build
npm start
```

Back up via Supabase's own database backups (Settings → Database → Backups on
paid plans, or `pg_dump` against your connection string on any plan) and the
Storage bucket's contents — the app itself doesn't need a backup story beyond
that, since it holds no local state.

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
    db.ts                  Postgres access layer (all/get/run/transaction)
    data.ts                Every read/write the app performs (all async)
    uploads.ts             Supabase Storage client
    auth.ts, api.ts        Guards, CSRF, rate limiting
    config.ts              Central settings (React-cached per request)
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
