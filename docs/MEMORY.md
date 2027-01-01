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

---

## 2026-12-22 — Slice `003` (`FEAT-03`)

### Completed
- **Slice `003` (`FEAT-03` — Mobile-First Live Ball-by-Ball Scorer & Offline Sync):**
  - Added `extra_type` and `wicket_type` enums plus `deliveries` table (`src/db/schema/deliveries.ts`, migration `0003_add_deliveries.sql`) with `UNIQUE(client_event_id)` and `UNIQUE(innings_id, sequence_number)`.
  - Added Zod validation & DTOs in `src/lib/validators/scoring.ts` enforcing extra/wicket consistency and excluding `retired_hurt` from counted wickets.
  - Implemented `getScorerState`, transactional idempotent `syncDeliveries`, soft-delete `undoLastDelivery`, `completeInnings`, and Coach-only `updateLastDelivery` in `src/lib/services/scoring.service.ts` (including 2nd-innings `targetRuns` chase auto-completion).
  - Wired `/api/v1/matches/[matchId]/scorer-state`, `/deliveries/sync`, `/undo`, `/last-delivery`, and `/complete` routes.
  - Built `IndexedDB` (`idb`) delivery queue (`src/lib/offline/delivery-queue.ts`) and `useScorer` hook (`src/hooks/use-scorer.ts`) with offline-first Undo and automatic reconnect sync.
  - Built mobile-first `/teams/[teamId]/matches/[matchId]/score` (`live-scorer.tsx`, `wicket-sheet.tsx`, `bowler-sheet.tsx` with previous-bowler lock, chase counter + win/tie result banner) and unified the Squad Roster (`roster-manager.tsx`) into a single card list with circular avatars, emails, and specialties.
  - Added 6 Vitest unit tests in `tests/scoring-sync.test.ts` (21/21 total passing across 3 suites) on branch `feat/live-ball-scorer`.

### Additional Conventions & Gotchas
- **Sequence Numbers After Soft-Delete Undo:** Because `deliveries_innings_sequence_uidx` covers all rows including `is_deleted = true`, `syncDeliveries` filters out already-synced `clientEventId`s first and assigns `sequenceNumber` from `MAX(sequence_number)` (across all rows) inside the transaction.
- **Modal State Reset on Open:** `WicketSheet` and `LastDeliveryEditor` should be conditionally mounted when open (and/or reset via `useEffect` on `open`) so stale `striker.id` state from an earlier over is never reused.
- **Next Up:** Slice `004` (`FEAT-04` — Live Match Scoreboard & Privacy-Enforced Scorecard).

---

## 2026-12-23 — Slice `004` (`FEAT-04`)

### Completed
- **Slice `004` (`FEAT-04` — Live Match Scoreboard & Scorecard):**
  - Added Zod schemas and DTOs in `src/lib/validators/scoreboard.ts` for `GET /live` and `GET /scorecard` (`matchIdParamSchema`, `liveScoreboardResponseSchema`, `matchScorecardResponseSchema`).
  - Implemented `getLiveScoreboard`, `getMatchScorecard`, `aggregateInningsScorecard`, and `computeMatchResultSummary` in `src/lib/services/scoreboard.service.ts` (handling extras, `X.Y` overs, maidens, excluding byes/leg-byes from bowler runs, excluding `wide` from batter balls faced, and `retired_hurt`).
  - Wired `GET /api/v1/matches/[matchId]/live` and `GET /api/v1/matches/[matchId]/scorecard` with Better Auth session checks, UUID validation, and `Cache-Control: private, no-store` headers.
  - Added `fetchLiveScoreboard` / `fetchMatchScorecard` in `src/lib/api-client.ts` and 4-second smart-polling hooks (`useLiveScoreboard`, `useMatchScorecard` with `refetchIntervalInBackground: false`) in `src/hooks/use-scoreboard.ts`.
  - Built `/teams/[teamId]/matches/[matchId]` (`page.tsx`, `live-scoreboard.tsx`, `match-scorecard.tsx`) with **Live Scoreboard** and **Scorecard** tabs, skeleton loading, `"Match hasn't started yet"` scheduled empty state, and **View match** links in `match-list.tsx`.
  - Updated `getLiveScoreboard` and `getMatchScorecard` per user review so `player` accounts see the full live scoreboard and full match scorecard (no hidden teammate lines or Privacy Mode banner).
  - Added 4 Vitest unit tests in `tests/scoreboard-privacy.test.ts` (25/25 total passing across 4 suites) on branch `feat/live-scoreboard-scorecard`.

### Additional Conventions & Gotchas
- **Scoreboard & Scorecard Visibility:** Both `GET /live` and `GET /scorecard` return full team/player lines for `coach`, `scorer`, and `player` (while still requiring team membership and setting `Cache-Control: private, no-store`).
- **Next Up:** Slice `005` (`FEAT-05` — Role-Restricted Cricket Analytics Dashboard).

---

## 2026-12-23 — Slice `005` (`FEAT-05`)

### Completed
- **Slice `005` (`FEAT-05` — Role-Restricted Cricket Analytics Dashboard):**
  - Added Zod query-param and response DTO schemas in `src/lib/validators/analytics.ts` for `/analytics/overview` and `/analytics/trends`.
  - Implemented `getAnalyticsOverview`, `getAnalyticsTrends`, `computeAnalyticsOverviewFromData`, `computeRunRateWorm`, and `computePlayerForm` in `src/lib/services/analytics.service.ts` with normalized custom-phase aggregation across different overs limits and strict `coach`-only `playerId` filtering.
  - Wired `GET /api/v1/teams/[teamId]/analytics/overview` and `GET /api/v1/teams/[teamId]/analytics/trends` with Better Auth session checks, Zod query validation, and `Cache-Control: private, no-store` headers.
  - Added `fetchAnalyticsOverview` / `fetchAnalyticsTrends` in `src/lib/api-client.ts` and React Query hooks (`useAnalyticsOverview`, `useAnalyticsTrends`) in `src/hooks/use-analytics.ts`.
  - Built `/teams/[teamId]/analytics` (`page.tsx`, `analytics-dashboard.tsx`, `run-rate-worm-chart.tsx`, `player-form-chart.tsx`) with Coach player/match/date/`lastN` filters, Batting/Bowling/Fielding/Phase cards, Recharts Run-Rate Worm & Last-*N* Form charts, and **Analytics** navigation links from `/teams` and `/matches`.
  - Added 4 Vitest unit tests in `tests/analytics.test.ts` (29/29 total passing across 5 suites) on branch `feat/cricket-analytics-dashboard`.

### Additional Conventions & Gotchas
- **Role-Restricted Analytics Privacy:** On `/analytics/overview` and `/analytics/trends`, `coach` can query any player or team-wide stats, while `player` and `scorer` have `playerId` overridden server-side with `callerPlayerProfileId` (receiving only their own metrics + team-level `runRateWorm`).
- **Next Up:** Slice `006` (`FEAT-06` — Post-Match Coaching Notes & Player Feedback).

---

## 2026-12-24 — Brand Design & UI Polish (`Crimson Seam & Daylight Chalk`)

### Completed
- **Visual Design System & Stitch Prototyping (`designer` skill + StitchMCP):**
  - Explored 4 light-mode themes in Stitch (`projects/1317096067039505184`) and locked **Option B — Crimson Seam & Daylight Chalk** (`#FAFAFA` canvas, `#FFFFFF` cards, `#E4E4E7` borders, `#E11D48` primary, `Space Grotesk` / `Inter` / `JetBrains Mono`, `0.5rem` radius) in `docs/BRAND_DESIGN.md` (`🟢 APPROVED`).
  - Designed, visually approved, and documented all 7 MVP screens in `docs/UI_SPEC/001-team-hub.md` through `007-analytics-dashboard.md` (committed to `main` as `747388a` and `6c08749`).
- **UI Implementation & `shadcn/ui` Primitives (branch `feat/ui-polish-crimson-seam`):**
  - Added 15 `shadcn/ui` (`base-nova`) primitives in `src/components/ui/` (`avatar`, `badge`, `card`, `checkbox`, `dialog`, `dropdown-menu`, `input`, `label`, `select`, `separator`, `sheet`, `skeleton`, `switch`, `table`, `tabs`) (`9d0268b`).
  - Applied **Crimson Seam & Daylight Chalk** CSS tokens in `src/app/globals.css` and Google Fonts (`Space_Grotesk`, `Inter`, `JetBrains_Mono`) in `src/app/layout.tsx`.
  - Built shared `256px` left sidebar shell (`src/components/layout/app-shell.tsx` + `src/app/(dashboard)/layout.tsx` wrapped in `<Suspense>`) with `Teams`, `Matches`, `Live Scorer`, `Analytics`, invite-code widget, user card, and mobile `< 1024px` `Sheet` drawer.
  - Polished `/teams` (4-card KPI strip, search + role tabs, single-CTA `Matches →` cards), `/roster` (7-day invite card, specialty tabs, crimson `Switch` for Scorer permission), `/matches` + `CreateMatchWizardDialog` (3-step wizard: Details + Venue dropdown/edit, Overs `5/10/20/Custom` + Player limit with no phases, Playing Squad search/filters/Select All), `/score` (Crimson Seam hero card, color-coded ball chips, `>= 52px` thumb keypad), `/matches/[matchId]`, and `/analytics` (`3a96791`).
  - Verified `pnpm typecheck`, `pnpm test` (29/29 across 5 suites), and `pnpm build` (19/19 routes).

### Additional Conventions & Gotchas
- **Next.js 16 Layout `Suspense` for URL Hooks:** Any client shell in `src/app/(dashboard)/layout.tsx` that calls `usePathname()` or `useParams()` must be wrapped in `<Suspense>` for `next build` (Cache Components enabled) to prerender dynamic routes.
- **`shadcn/ui` `Label` + Biome:** Generated `src/components/ui/label.tsx` triggers Biome `lint/a11y/noLabelWithoutControl` because `htmlFor` is passed via `...props`; keep the `biome-ignore` comment above `<label>`.
- **Next Up:** Merge `feat/ui-polish-crimson-seam` into `main` when ready, then proceed to Slice `006` (`FEAT-06` — Post-Match Coaching Notes & Player Feedback).

---

## 2026-12-25 — Live Scorer UX, Team Workspace Switcher & Analytics Redesign

### Completed
- **Live Scorer UX (`src/components/scorer/`, `src/lib/services/scoring.service.ts`, `src/lib/validators/scoring.ts`):**
  - Added `OpeningPlayersDialog` (`src/components/scorer/opening-players-dialog.tsx`) that pops up when a new innings starts (`mergedDeliveries.length === 0`), prompting for Opening Striker, Opening Non-Striker, and Opening Bowler (filtering bowlers to Bowlers/All-Rounders via `bowlingStyle`, with a safe fallback if none are tagged) (`72dc889`).
  - Replaced directly editable `<select>` inputs in `live-scorer.tsx` with read-only Active Players cards + an **Edit** toggle using `shadcn/ui` `Select` components, and added `Bat:` / `Bowl:` team differentiator badges in the header and player groups (`72dc889`).
- **Team Workspace Switcher (`src/components/layout/app-shell.tsx`):**
  - Added a `DropdownMenu` Team Workspace Switcher at the top of the sidebar with `localStorage` (`creaseiq.activeTeamId`) persistence, smart route switching across `/roster`, `/matches`, and `/analytics`, and scoped workspace navigation links (`4770f38`).
- **Analytics Dashboard Redesign (`src/components/analytics/analytics-dashboard.tsx`, `src/components/analytics/analytics-charts.tsx`):**
  - Replaced raw HTML controls/tables/cards with `shadcn/ui` (`Card`, `Select`, `Input`, `Label`, `Badge`, `Button`, `Tabs`, `Table`, `Skeleton`).
  - Added meaningful filters (Player/Match `Select`, `All Time` / `Last 7 Days` / `Last 30 Days` range presets, segmented `Last 3/5/10` form window, and active filter `Badge` chips).
  - Organized metrics into `Overview`, `Batting`, `Bowling`, and `Fielding` tabs with dedicated Recharts charts (`BattingScoringSplitChart`, `DismissalBreakdownChart`, `BattingPhaseChart`, `BattingFormChart`, `BowlingControlChart`, `BowlingFormChart`, `BowlingPhaseChart`, `FieldingBreakdownChart`) (`32f9a62`).
- **Team Hub Join Link & Match Toss Setup (`src/app/(dashboard)/teams/page.tsx`, `src/components/matches/match-list.tsx`, `src/lib/services/match.service.ts`, `src/lib/validators/matches.ts`):**
  - Added a Coach-only **Join Link** button & `TeamJoinLinkDialog` directly on `/teams` cards so team owners can generate and copy 7-day `/join?token=...` links without leaving Team Hub (`9d80f91`).
  - Added optional `firstBattingSide` to `updateMatchStatusSchema` / `updateMatchStatus` and a **Start Match · Toss & Innings** dialog in `match-list.tsx` so coaches pick which side bats first before starting a scheduled match (`9d80f91`).
- **Unprotected Landing Page & Home Navigation (`src/app/page.tsx`, `src/components/layout/app-shell.tsx`, `src/app/(auth)/*/page.tsx`):**
  - Replaced the generic Next.js starter page at `/` with a **Crimson Seam & Daylight Chalk** CreaseIQ landing page linking to `/signup`, `/login`, and `/teams` (`56a0cee`).
  - Linked the sidebar/mobile CreaseIQ brand header + a dedicated **Home** icon button to `/`, and added **Back to Home** links on `/login`, `/signup`, and `/forgot-password` (`56a0cee`).
  - Verified `pnpm typecheck`, `pnpm test` (29/29 across 5 suites), and `pnpm build` (19/19 routes).

### Additional Conventions & Gotchas
- **`@base-ui/react/select` `SelectValue` Label Formatting:** Base UI's `SelectValue` renders the raw `value` (e.g. UUID) unless given a `children` formatter function `(value) => ...`; use non-empty sentinel values like `'all'` instead of `''` for "All" options.
- **Next Up:** Merged `feat/ui-polish-crimson-seam` into `main`; proceed to Slice `006` (`FEAT-06` — Post-Match Coaching Notes & Player Feedback).

---

## 2026-12-26 — Matches List Pagination & Local DB Cleanup

### Completed
- **Matches List Pagination (`src/components/ui/pagination.tsx`, `src/components/matches/match-list.tsx`):**
  - Added the `shadcn/ui` (`base-nova`) `Pagination` primitive (`src/components/ui/pagination.tsx`, removing redundant `role="navigation"` on `<nav>` for Biome a11y).
  - Paginated filtered matches on `/teams/[teamId]/matches` at 6 matches per page (`MATCHES_PER_PAGE = 6`), resetting to page 1 on search/status filter changes and rendering `Showing X–Y of Z matches` with Previous/Next and ellipsis controls.
  - Verified `pnpm typecheck`, `pnpm test` (29/29 across 5 suites), and `pnpm build` (19/19 routes).
- **Local Postgres Cleanup:**
  - Cleaned local `"user"` and `player_profiles` tables to retain only `Nikhil Harmalkar` and `DJ` while preserving historical `match_squads` via `placeholder_name`.
- **Next Up:** Proceed to Slice `006` (`FEAT-06` — Post-Match Coaching Notes & Player Feedback).

---

## 2026-12-29 — Pre-Launch Specs & Slice `006` (`FEAT-06`)

### Completed
- **Pre-Launch Spec & Slice Planning (`8b256e0`):**
  - Replaced `FEAT-06`/`FEAT-07` backlog items with 4 pre-launch P0 features (`FEAT-06` User Settings & Global Cricket Profile, `FEAT-07` Coach Roster Removal & Match Soft-Delete, `FEAT-08` Team Events Schedule Board, `FEAT-09` Coach-to-Player Email Messaging) across `docs/PRD.md`, `docs/SCHEMA_MODEL.md`, `docs/api/` (`README.md`, `settings.md`, `teams.md`, `matches.md`), and `docs/tasks/` (`006`–`009`).
- **Slice `006` (`FEAT-06` — User Settings & Global Cricket Profile on `feat/user-settings-profile`):**
  - Added `playing_role` enum (`batsman`, `bowler`, `all_rounder`, `wicketkeeper`), `playingRole`, `battingStyle`, `bowlingStyle`, and `emailNotificationsEnabled` (`default: true`) on `user`, `playingRole` on `player_profiles`, Better Auth `additionalFields`, and migration `0004_add_user_settings_and_role.sql` (`ddd26ac`).
  - Added Zod contracts in `src/lib/validators/settings.ts` and authenticated avatar upload signatures (`folder: 'creaseiq/avatars'`) in `src/app/api/v1/uploads/logo-signature/route.ts` (`01d6cae`).
  - Implemented `getUserProfileSettings` and transactional `updateUserProfileSettings` (syncing `name`, `playingRole`, `battingStyle`, `bowlingStyle` across all `player_profiles` owned by `userId`) in `src/lib/services/settings.service.ts` + `GET`/`PATCH /api/v1/settings/profile` (`ea327fd`).
  - Added typed client helpers in `src/lib/api-client.ts`, React Query hooks in `src/hooks/use-settings.ts` (`79ac55f`), and the sectioned `/settings` UI (`General`, `Cricket Profile`, `Notifications`, `Security` via `authClient.changePassword`) + sidebar link in `src/components/settings/settings-shell.tsx`, `src/app/(dashboard)/settings/page.tsx`, and `src/components/layout/app-shell.tsx` (`ce40b6d`).
  - Added 7 Vitest unit tests in `tests/settings-profile.test.ts` and verified `pnpm typecheck`, `pnpm test` (`36/36` passing across 6 suites), and `pnpm build` (`21/21` routes) (`ada8caa`).

### Additional Conventions & Gotchas
- **PowerShell `(dashboard)` Path Quoting:** Route group parentheses like `src/app/(dashboard)/settings/page.tsx` must be single-quoted in Windows PowerShell commands (`'src/app/(dashboard)/...'`) so PowerShell doesn't parse `(dashboard)` as a subexpression.
- **Next Up:** Run `pnpm db:migrate` locally, test `/settings`, then proceed to Slice `007` (`FEAT-07` — Coach Roster Removal & Match Soft-Delete).

---

## 2026-12-30 — Slice `007` (`FEAT-07` — Coach Roster Removal & Match Soft-Delete)

### Completed
- **Slice `007` (`FEAT-07` on `feat/roster-kick-match-soft-delete`):**
  - Added `deletedAt` (`timestamp('deleted_at', { withTimezone: true })`) and `matches_team_deleted_idx` to `src/db/schema/matches.ts` with migration `0005_add_matches_deleted_at.sql` (`12d6e1f`).
  - Implemented `assertCanKickMember` (409 `CONFLICT` on self-kick) and transactional `kickTeamMember` (deletes `member` row + marks `player_profiles.isActive = false` while preserving past match scorecard stats) in `src/lib/services/team.service.ts`, plus `isActive = true` reactivation when a kicked player rejoins via invite in `src/lib/services/invite.service.ts` (`3ad4dd3`).
  - Implemented `assertCanDeleteMatch` (422 `CONFLICT` for `live` matches) and `softDeleteMatch` in `src/lib/services/match.service.ts`, and added `isNull(matches.deletedAt)` filters across `match.service.ts`, `scoreboard.service.ts`, and `analytics.service.ts` (`c29022e`).
  - Wired Coach-only `DELETE /api/v1/teams/[teamId]/members/[memberId]` and `DELETE /api/v1/matches/[matchId]` route handlers (`747072d`).
  - Added `kickTeamMemberRequest` / `softDeleteMatchRequest` in `src/lib/api-client.ts` and Coach-only Kick / Delete confirmation dialogs in `src/components/teams/roster-manager.tsx` and `src/components/matches/match-list.tsx` (`00f1f5c`).
  - Added 5 Vitest unit tests in `tests/admin-controls.test.ts` and verified `pnpm typecheck`, `pnpm test` (`41/41` passing across 7 suites), and `pnpm build` (`21/21` routes) (`e337400`).
- **Next Up:** Proceed to Slice `008` (`FEAT-08` — Team Events & Match-Day Schedule Board).

---

## 2026-12-30 — Slice `008` (`FEAT-08`) & Auth/Settings UX Polish

### Completed
- **Slice `008` (`FEAT-08` — Team Events & Match-Day Schedule Board on `feat/team-events-board`):**
  - Added `teamEvents` table (`id`, `teamId`, `title`, `venue`, `eventAt`, `createdBy`, `createdAt`, `updatedAt`) in `src/db/schema/teams.ts`, migration `0006_add_team_events.sql`, and Zod schemas in `src/lib/validators/events.ts` (`8f412f6`).
  - Implemented `listTeamEvents`, `createTeamEvent`, `updateTeamEvent`, and `deleteTeamEvent` in `src/lib/services/events.service.ts` + `/api/v1/teams/[teamId]/events` & `[eventId]` route handlers (`23f723a`).
  - Added typed fetchers in `src/lib/api-client.ts`, React Query hooks in `src/hooks/use-events.ts` (`95bdab6`), `/teams/[teamId]/events` UI (`src/components/events/events-board.tsx`) wrapped in `<Suspense>` (`8f33b6d`), and the **Events** sidebar link in `src/components/layout/app-shell.tsx` (`af19bb9`).
  - Added 5 Vitest unit tests in `tests/team-events.test.ts` and verified `pnpm typecheck`, `pnpm test` (`46/46` passing across 8 suites), and `pnpm build` (`22/22` routes) (`8960100`).
- **Home, Settings & Dashboard Auth Polish:**
  - Replaced `Sign In` / `Get Started` on `/` (`src/app/page.tsx`) with a circular profile avatar dropdown (`Teams`, `Settings`, `Logout`) when signed in (`3d97157`).
  - Isolated per-section `savingSection` loading state (`bd65bb4`) and added `5.5s` auto-dismiss for `profileFeedback` (`218fb5b`) in `src/components/settings/settings-shell.tsx`.
  - Added unauthenticated redirect to `/login` inside `SharedAppShell` (`src/components/layout/app-shell.tsx`) so dashboard routes never flash unauthenticated error states (`d9a23ca`).
- **Next Up:** Merge `feat/team-events-board` into `main` when ready, then proceed to Slice `009` (`FEAT-09` — Coach-to-Player Email Messaging).

---

## 2026-12-31 — Slice `009` (`FEAT-09`) & Instant Navigation Fix

### Completed
- **Slice `009` (`FEAT-09` — Coach-to-Player Email Messaging on `feat/coach-email-messaging`):**
  - Added `teamEmailLogs` table (`recipient_count >= 0` check, `(team_id, created_at DESC)` index) in `src/db/schema/teams.ts`, migration `0007_add_team_email_logs.sql`, and `sendTeamEmailSchema` + DTOs in `src/lib/validators/emails.ts` (`f120f74`).
  - Implemented Coach-only `listTeamEmailLogs` and `sendTeamEmail` (Resend one-way `no-reply` with `emailNotificationsEnabled` opt-out filtering, BCC privacy, and `team_email_logs` persistence) in `src/lib/services/email.service.ts` and `src/app/api/v1/teams/[teamId]/emails/route.ts` (`440288f`).
  - Added `fetchTeamEmailLogs` / `sendTeamEmail` in `src/lib/api-client.ts` and React Query hooks in `src/hooks/use-team-emails.ts` (`c0ed553`).
  - Built `TeamMessagingPanel` (`src/components/teams/team-messaging-panel.tsx`) and wired it in `src/components/teams/roster-manager.tsx` (`c4ce052`), then restructured it into a right-side `shadcn/ui` `Sheet` with **Team Message** and **History** tabs triggered by the header **Announcement** button on `src/app/(dashboard)/teams/[teamId]/roster/page.tsx` and per-player **Mail** buttons (`527fd50`).
  - Added 5 Vitest unit tests in `tests/team-emails.test.ts` and verified `pnpm typecheck`, `pnpm test` (`51/51` passing across 9 suites), and `pnpm build` (`22/22` routes) (`5bf380f`).
- **Next.js 16 Instant Navigation Fix:**
  - Updated `SharedAppShell` (`src/components/layout/app-shell.tsx`) to keep `{children}` rendered inside `<div className="hidden" aria-hidden="true">` during `isPending || !session?.user` so Next.js 16 Cache Components never drops dashboard segments (`/teams`) during prerendering (`8e77865`).

### Additional Conventions & Gotchas
- **Next.js 16 `cacheComponents` & Auth Guards in Layouts:** Never return early from a layout shell without rendering `{children}` (even while session state `isPending` is true), or Next.js raises `Next.js could not validate that a segment in your UI has instant navigation` (`instant-unrendered-segment`). Render `{children}` inside a visually hidden container until auth resolves.
- **Next Up:** Run `pnpm db:migrate`, configure `RESEND_API_KEY` / `RESEND_FROM_EMAIL`, and merge `feat/coach-email-messaging` into `main` when ready. All planned slices (`001`–`009`) are `Completed`.

---

## 2027-01-01 — Home/Auth Redesign, Creaze Rebrand, Team Venues & DatePicker (`feat/tweaks`)

### Completed
- **Stitch UI Specs & Home / Auth Redesign (`eca5830`):**
  - Designed and approved Screens `008` (`/`, `docs/UI_SPEC/008-home-landing.md`), `009` (`/login`, `docs/UI_SPEC/009-auth-login.md`), and `010` (`/signup`, `docs/UI_SPEC/010-auth-signup.md`) on Google Stitch (`projects/1317096067039505184`) and registered them in `docs/BRAND_DESIGN.md`.
  - Redesigned `/` (`src/app/page.tsx`) with a transparent navbar, editorial hero with 1px hairline grid and 3D-tilted live scoreboard card, Invitation Glimpse (`CRIQ-8492`), Platform Architecture Bento Grid, Coach Analytics Glimpse, dark `#18181B` CTA banner, and mobile responsiveness (`min-w-0` / `overflow-x-hidden`).
  - Redesigned `/login` and `/signup` around a shared 50/50 split-screen shell (`src/components/auth/auth-split-shell.tsx`).
- **Brand Assets, Auth Validation & Workspace Loader (`9eeeb2e` + follow-ups):**
  - Added `public/brand/logo.svg`, `icon-192.svg`, `icon-512.svg`, updated `public/manifest.webmanifest` & `src/app/layout.tsx` icons, and created `<BrandLogo />` (`src/components/brand-logo.tsx`) switching between icon (`< 1024px`) and full logo (`>= 1024px`).
  - Rebranded user-facing strings, email templates (`src/lib/services/email.service.ts`, `src/lib/auth.ts`), upload folder (`creaze/avatars`), and metadata from `CreaseIQ` to **Creaze**.
  - Added `src/lib/validators/auth.ts` (`signupSchema`, `loginSchema`, `signupPasswordSchema` excluding `^`, `(`, `)`), `src/components/auth/password-input.tsx` (eye toggle), separate First/Last name fields on `/signup`, progressive email-first reveal on `/login`, and ghost watermark icon behind the auth card.
  - Added `<WorkspaceLoader />` (`src/components/layout/workspace-loader.tsx`) with animated Creaze icon in `src/app/(dashboard)/layout.tsx` and `src/components/layout/app-shell.tsx`.
- **Player Name Split, Team Venues & shadcn `DatePicker`:**
  - Split Full Name into **First Name** and **Last Name** in `src/components/settings/settings-shell.tsx`.
  - Added team-scoped **Team Venues** persistence in `organization.metadata` (`src/lib/validators/teams.ts`, `src/lib/services/team.service.ts`, `src/components/teams/team-settings-shell.tsx`) and wired `CreateMatchWizardDialog` (`src/components/matches/create-match-wizard-dialog.tsx`) to show only saved team venues in the Venue dropdown.
  - Installed `shadcn/ui` `calendar` and `popover` (`src/components/ui/calendar.tsx`, `src/components/ui/popover.tsx`) and created `<DatePicker />` (`src/components/ui/date-picker.tsx`) replacing native `type="date"` inputs in `create-match-wizard-dialog.tsx`, `match-setup-form.tsx`, and `analytics-dashboard.tsx`.
  - Verified `pnpm typecheck`, `pnpm build` (`23/23` static pages generated), and `biome check` on modified files.
