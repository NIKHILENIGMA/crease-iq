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
