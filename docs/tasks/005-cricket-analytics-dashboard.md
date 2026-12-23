
# Slice `005`: Role-Restricted Cricket Analytics Dashboard (`FEAT-05`)

- **Feature ID:** `FEAT-05`
- **Phase / Priority:** `Phase 1: MVP Core / P0`
- **Status:** `Completed` *(`implement` sets `In Progress` when TASK-01 starts and `Completed` when all tasks are `COMPLETED`)*
- **Derived From:** [`docs/PRD.md`](../PRD.md), [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)
- **Started:** `2026-12-23`
- **Completed:** `2026-12-23`

---

## 1. What We Are Building (Human Overview)
Coaches, Scorers, and Players can open a role-restricted Cricket Analytics Dashboard at `/teams/[teamId]/analytics` to inspect ball-by-ball batting, bowling, fielding, custom-phase, over-by-over run-rate worm, and last-*N*-matches form trends. Coaches can filter across the whole team or drill into any player, match, or date range, while Scorers and Players automatically see only their own personal stats and form trends (plus the team-level run-rate worm for any selected match).

### User Flow
1. User navigates to `/teams/[teamId]/analytics` from the Teams, Roster, or Matches page.
2. If the team has no `completed` or `live` matches (or no deliveries recorded yet), a clear **"No match data yet"** empty state renders with a link to Matches.
3. **Coach** sees filter controls for Player, Match, Date Range (`from` / `to`), and `lastN` matches (`3`, `5`, `10`), plus full batting, bowling, fielding, custom-phase SR/Economy breakdowns, an over-by-over **Run-Rate Worm** chart, and a **Last-N Form** chart.
4. **Scorer** and **Player** see the same dashboard scoped strictly server-side to their own `playerProfileId` (no player selector, no teammates' stats), alongside the team-level Run-Rate Worm when a match is selected.

---

## 2. Deep-Dive Spec References
*(Read only the spec needed for the active task—do not duplicate their contents here.)*

- **Data Model & Schema:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md) *(Tables: `matches`, `match_phases`, `match_squads`, `innings`, `deliveries`, `player_profiles` — no new migrations required)*
- **API Contracts:** [`docs/api/analytics.md`](../api/analytics.md), [`docs/api/README.md`](../api/README.md) *(Endpoints: `GET /api/v1/teams/:teamId/analytics/overview`, `GET /api/v1/teams/:teamId/analytics/trends`)*

---

## 3. Key Business Rules & Scope Boundary
- **Permissions & Server-Side Privacy:** Any authenticated team member (`coach`, `scorer`, `player`) can read `/analytics/overview` and `/analytics/trends` (`403` for non-members, `401` when unauthenticated). When `caller.role !== 'coach'` (`player` or `scorer`), the server ignores/overrides any `playerId` query param with `caller.playerProfileId` so teammates' individual stats are never returned; responses use `Cache-Control: private, no-store`.
- **Match Scope & Custom Phase Aggregation:** By default, analytics aggregate `completed` and `live` matches (excluding `scheduled` and `abandoned` unless explicitly requested via `matchId`). Custom `match_phases` are matched by `deliveries.over_number BETWEEN start_over AND end_over` and grouped across matches by normalized phase name (case-insensitive trimmed name) so differing overs limits aggregate cleanly.
- **Cricket Stat Math Rules:**
  - **Batting:** `strikeRate = (runs / legalBallsFaced) * 100` (`wide` excluded from `ballsFaced`; bat runs on `no_ball` credit batter; `retired_hurt` does not count as a dismissal/out). `boundaryPct = ((4s*4 + 6s*6) / totalRuns) * 100`. `dotBallPct` = % of `ballsFaced` (excluding wides) with `runsBatter === 0`.
  - **Bowling:** `economy = (runsConceded / legalBalls) * 6` (`bye`/`leg_bye` excluded from `runsConceded`; `run_out` and `retired_hurt` excluded from `wickets`). `dotBallPct` = % of legal deliveries with 0 bowler-conceded runs.
- **Out of Scope (Next Slices):** Post-match private coaching notes (`FEAT-06`) and PDF/CSV exports (`FEAT-07`).

---

## 4. Cohesive Execution Plan (Layer by Layer)

> **Execution Rule:**
> 1. Read only this slice plan + the `Spec Ref` listed on the active task.
> 2. Edit only the `Declared Target Files` for that task.
> 3. Run the `Verification Command`, then get developer approval before marking `COMPLETED`.
>
> **Task Statuses:** `TO_DO` ➔ `IN_PROGRESS` ➔ `COMPLETED`. Keep the Progress Overview table and each task's `Status` line in sync.

### Progress Overview

| Task | Layer | Title | Status |
|---|---|---|---|
| `TASK-01` | Contracts | Analytics Overview & Trends Query/Response Zod Schemas | `COMPLETED` |
| `TASK-02` | Services | Cricket Analytics Aggregator, Phase/Worm/Form Math & Role Privacy | `COMPLETED` |
| `TASK-03` | API Routes | `GET /analytics/overview` and `GET /analytics/trends` Endpoints | `COMPLETED` |
| `TASK-04` | Client State | Typed Analytics Fetchers & React Query Hooks | `COMPLETED` |
| `TASK-05` | UI Views | Role-Restricted Analytics Dashboard, Filters & Recharts Charts | `COMPLETED` |
| `TASK-06` | Verification | Dedicated Unit Tests (Math, Phases, Worm, Form, Privacy) & Build | `COMPLETED` |

---

### `TASK-01` [Contracts]: Analytics Overview & Trends Query/Response Zod Schemas
- **Spec Ref:** [`docs/api/analytics.md`](../api/analytics.md), [`docs/api/README.md`](../api/README.md)
- **Declared Target Files:**
  - `src/lib/validators/analytics.ts`
- **Goal:** Define Zod query-param schemas (`playerId`, `matchId`, `from`, `to`, `lastN`) and response DTOs for `GET /analytics/overview` (batting, bowling, fielding, dismissals, phase-wise splits, filter options) and `GET /analytics/trends` (`runRateWorm`, `playerForm`).
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-02` [Services]: Cricket Analytics Aggregator, Phase/Worm/Form Math & Role Privacy
- **Spec Ref:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md), [`docs/api/analytics.md`](../api/analytics.md)
- **Declared Target Files:**
  - `src/lib/services/analytics.service.ts`
- **Goal:** Implement `getAnalyticsOverview` and `getAnalyticsTrends` with team membership guards, strict `coach`-only `playerId` filtering (forcing `caller.playerProfileId` for `player`/`scorer`), normalized custom-phase aggregation, over-by-over `runRateWorm`, and `lastN` `playerForm`.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-03` [API Routes]: `GET /analytics/overview` and `GET /analytics/trends` Endpoints
- **Spec Ref:** [`docs/api/analytics.md`](../api/analytics.md), [`docs/api/README.md`](../api/README.md)
- **Declared Target Files:**
  - `src/app/api/v1/teams/[teamId]/analytics/overview/route.ts`
  - `src/app/api/v1/teams/[teamId]/analytics/trends/route.ts`
- **Goal:** Wire `GET /api/v1/teams/[teamId]/analytics/overview` and `GET /api/v1/teams/[teamId]/analytics/trends` with Better Auth session checks, Zod query validation, `Cache-Control: private, no-store` headers, and uniform `{ data }` / `{ error }` JSON envelopes.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-04` [Client State]: Typed Analytics Fetchers & React Query Hooks
- **Spec Ref:** [`docs/api/analytics.md`](../api/analytics.md), [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)
- **Declared Target Files:**
  - `src/lib/api-client.ts`
  - `src/hooks/use-analytics.ts`
- **Goal:** Add typed `fetchAnalyticsOverview` and `fetchAnalyticsTrends` methods to `api-client.ts` and build `useAnalyticsOverview` / `useAnalyticsTrends` React Query hooks keyed by `teamId` and filter parameters.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-05` [UI Views]: Role-Restricted Analytics Dashboard, Filters & Recharts Charts
- **Spec Ref:** [`docs/PRD.md`](../PRD.md) *(FEAT-05)*, [`docs/api/analytics.md`](../api/analytics.md)
- **Declared Target Files:**
  - `src/app/(dashboard)/teams/[teamId]/analytics/page.tsx`
  - `src/components/analytics/analytics-dashboard.tsx`
  - `src/components/analytics/run-rate-worm-chart.tsx`
  - `src/components/analytics/player-form-chart.tsx`
  - `src/app/(dashboard)/teams/page.tsx`
  - `src/components/matches/match-list.tsx`
- **Goal:** Build `/teams/[teamId]/analytics` with Coach player/match/date/`lastN` filters (hidden player selector for `player`/`scorer`), Batting/Bowling/Fielding/Phase cards, Recharts Run-Rate Worm & Last-*N* Form charts, skeleton loading, `"No match data yet"` empty state, and **Analytics** navigation links from `/teams` and `/matches`.
- **Verification Command:** `pnpm typecheck && pnpm lint && pnpm build`
- **Status:** `COMPLETED`

### `TASK-06` [Verification]: Dedicated Unit Tests (Math, Phases, Worm, Form, Privacy) & Build
- **Spec Ref:** [`docs/PRD.md`](../PRD.md) *(FEAT-05 Acceptance Criteria)*
- **Declared Target Files:**
  - `tests/analytics.test.ts`
- **Goal:** Verify batting/bowling/fielding math, custom-phase normalization across different overs limits, `runRateWorm` & `playerForm` calculations, strict `player`/`scorer` privacy enforcement (`playerId` override), `401`/`403` guards, and full production build health.
- **Verification Command:** `pnpm test && pnpm build`
- **Status:** `COMPLETED`

---

## 5. Where We Ended & Continuity Notes
*(Filled by `implement` once all tasks are complete)*

- **Final Status:** `Completed` (`2026-12-23`)
- **Files Modified / Created:**
  - `src/lib/validators/analytics.ts`
  - `src/lib/services/analytics.service.ts`
  - `src/app/api/v1/teams/[teamId]/analytics/overview/route.ts`, `src/app/api/v1/teams/[teamId]/analytics/trends/route.ts`
  - `src/lib/api-client.ts`, `src/hooks/use-analytics.ts`
  - `src/app/(dashboard)/teams/[teamId]/analytics/page.tsx`, `src/components/analytics/analytics-dashboard.tsx`, `src/components/analytics/run-rate-worm-chart.tsx`, `src/components/analytics/player-form-chart.tsx`, `src/app/(dashboard)/teams/page.tsx`, `src/components/matches/match-list.tsx`
  - `tests/analytics.test.ts`
- **Known Limitations / Deferred to Future Slices:**
  - Post-match private coaching notes and player feedback (`FEAT-06`); exportable PDF/CSV match reports (`FEAT-07`).
- **Recommended Next Slice:** `[006-post-match-coaching-notes.md](./006-post-match-coaching-notes.md)` (`FEAT-06`)
