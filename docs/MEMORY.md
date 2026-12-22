# Project Development Memory (`docs/MEMORY.md`)

## 2026-12-22 — Foundation & Slice `001` (`FEAT-01`)

### Completed
- **Planning & Architecture:** Created `docs/CONTEXT.md`, `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/SCHEMA_MODEL.md`, and `docs/api/*.md` for **CreaseIQ** (Cricket Performance Tracker & Live Scorer).
- **Project Scaffold:** Bootstrapped Next.js 16 (App Router, TS, Tailwind CSS v4, Biome, `pnpm`), `shadcn/ui` v4, Drizzle ORM, Better Auth (`organization` plugin), Vitest, Husky v9, Commitlint, `docker-compose.yml`, and `.github/workflows/ci.yml`.
- **Slice `001` (`FEAT-01` — Teams, Onboarding & Roles):**
  - Implemented Better Auth + `team_invite_links` + `player_profiles` schema and migrations (`0000_quick_avengers.sql`, `0001_add_invitation_created_at.sql`).
  - Built `/api/auth/[...all]`, `/api/v1/teams`, `/api/v1/teams/[teamId]/players`, `/api/v1/teams/[teamId]/invites`, `/api/v1/teams/[teamId]/members/[memberId]/role`, `/api/v1/invites/accept`, and `/api/v1/uploads/logo-signature`.
  - Built mobile-first `/login`, `/signup`, `/forgot-password`, `/teams`, `/teams/[teamId]/roster`, and `/join` views.
  - Simplified onboarding based on live testing: removed manual "Add player profile" and `player_claim` UI/API in favor of 7-day `team_join` links with automatic `player_profiles` creation on team creation and invite acceptance.
  - Added 7 Vitest unit tests in `tests/teams-and-invites.test.ts` (all passing).

### Conventions & Gotchas Discovered
- **Dual Postgres Driver (`src/db/index.ts`):** `@neondatabase/serverless` (`neon-http`) uses HTTPS and fails with `ECONNREFUSED` against local Docker Postgres (`localhost:5432`). `src/db/index.ts` now auto-selects `drizzle-orm/node-postgres` (`pg.Pool`) for local Postgres and `neon-http` when `DATABASE_URL` contains `neon.tech`. Avoid `neon-http`-only `db.batch()` in services.
- **Better Auth `invitation` Schema:** Better Auth 1.7.31 `organization()` plugin requires `invitation.createdAt` (`created_at`).
- **Drizzle Migration Naming:** Always pass `--name=<descriptive_slug>` when running `pnpm db:generate` (e.g. `pnpm db:generate -- --name=add_matches`).
- **shadcn/ui v4 + Next.js 16:** `Button` uses Base UI (no `asChild` prop—use `buttonVariants(...)` on `<Link>`). Client components using `useSearchParams()` or `useParams()` must be wrapped in `<Suspense>` for `next build`.

---

## 2026-12-22 — Slice `002` (`FEAT-02`)

### Completed
- **Slice `002` (`FEAT-02` — Match Setup & Flexible Format Configuration):**
  - Added `match_type`, `match_status`, and `innings_side` enums plus `matches`, `match_phases`, `match_squads`, and `innings` tables (`src/db/schema/matches.ts`, migration `0002_add_matches.sql`).
  - Added Zod validation & DTOs in `src/lib/validators/matches.ts` enforcing contiguous `1..oversLimit` phases (defaulting to single `Full Innings` when omitted), minimum 2 players/side, and disjoint `squadA`/`squadB` in `intra_squad` mode.
  - Implemented `createMatch`, `listTeamMatches`, and `updateMatchStatus` (`scheduled` ➔ `live` initializes `innings` 1 & 2) in `src/lib/services/match.service.ts`.
  - Wired `GET`/`POST /api/v1/teams/[teamId]/matches` and `PATCH /api/v1/matches/[matchId]/status`, plus typed `api-client.ts` helpers and `src/hooks/use-matches.ts`.
  - Built mobile-first `/teams/[teamId]/matches` and `/teams/[teamId]/matches/new` views (`match-list.tsx`, `match-setup-form.tsx`), added **Matches** / **Create match** navigation buttons on `/teams` and `/teams/[teamId]/roster`, and replaced the role `<select>` with a `Coach` badge for coach accounts in `roster-manager.tsx`.
  - Added 8 Vitest unit tests in `tests/matches-setup.test.ts` (15/15 total passing across both suites) and merged `feat/match-setup-squads` into `main`.

### Additional Conventions & Gotchas
- **Error Codes (`src/lib/http/envelope.ts`):** `ApiErrorCode` uses `'CONFLICT'` (with HTTP `422` for invalid state transitions) rather than `'INVALID_STATE'`.
- **Biome `noArrayIndexKey` & Windows CRLF:** Dynamic form lists must use stable draft IDs rather than array indices. On Windows with `core.autocrlf = true`, `pnpm lint` (`biome check .`) can flag pre-existing CRLF files; run `pnpm exec biome check --write` on modified files.
- **Next Up:** Slice `003` (`FEAT-03` — Mobile-First Live Ball-by-Ball Scorer & Offline Sync).
