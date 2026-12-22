# Slice `004`: Live Match Scoreboard & Privacy-Enforced Scorecard (`FEAT-04`)

- **Feature ID:** `FEAT-04`
- **Phase / Priority:** `Phase 1: MVP Core / P0`
- **Status:** `Completed` *(`implement` sets `In Progress` when TASK-01 starts and `Completed` when all tasks are `COMPLETED`)*
- **Derived From:** [`docs/PRD.md`](../PRD.md), [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)
- **Started:** `2026-12-22`
- **Completed:** `2026-12-22`

---

## 1. What We Are Building (Human Overview)
Team members (`coach`, `scorer`, and `player`) can open any match to follow the live team score, overs, run rate, target/chase status, and recent ball-by-ball outcomes with automatic 4-second smart polling while the match is `live`, then switch to the **Scorecard** tab for innings-by-innings batting, bowling, and fielding breakdowns. Privacy is enforced strictly on the server: `coach` and `scorer` see full squad and opponent lines, whereas `player` receives only team-level totals and their own batting, bowling, and fielding rows—never teammates' or external opponent placeholders' individual stats.

### User Flow
1. User taps a match card in `/teams/[teamId]/matches` (or navigates directly) to open `/teams/[teamId]/matches/[matchId]`.
2. If the match is `scheduled`, a clear **"Match hasn't started yet"** empty state renders with match metadata (and a **Start & Score** CTA for `coach`).
3. When `live`, `completed`, or `abandoned`, the **Live Scoreboard** tab displays innings totals, overs (`X.Y`), current/required run rate, recent balls, and—for `coach`/`scorer` only—current striker, non-striker, and bowler; polling runs every 4s while `live` and pauses automatically when the tab is hidden or the match finishes.
4. Switching to the **Scorecard** tab displays Innings 1 & 2 batting, bowling, and fielding tables (plus extras/fall-of-wickets summary), with `player` responses filtered server-side to only the caller's own stat lines and `Cache-Control: private, no-store` on every response.

---

## 2. Deep-Dive Spec References
*(Read only the spec needed for the active task—do not duplicate their contents here.)*

- **Data Model & Schema:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md) *(Tables: `matches`, `innings`, `match_squads`, `deliveries`, `player_profiles` — no new migrations required)*
- **API Contracts:** [`docs/api/matches.md`](../api/matches.md), [`docs/api/README.md`](../api/README.md) *(Endpoints: `GET /api/v1/matches/:matchId/live`, `GET /api/v1/matches/:matchId/scorecard`)*

---

## 3. Key Business Rules & Scope Boundary
- **Permissions & Server-Side Privacy:** Any authenticated team member (`coach`, `scorer`, `player`) can read `/live` and `/scorecard` (`403` for non-members, `401` when session expires). When `caller.role === 'player'`, `/live` omits individual `striker`, `nonStriker`, and `bowler` lines (returning team score, overs, run rate, target, and recent ball outcomes only), and `/scorecard` filters `battingLines`, `bowlingLines`, and `fieldingLines` server-side to **only** rows where `playerProfileId === caller.playerProfileId` (hiding both teammates and external opponent `placeholderName` rows).
- **Cache & Session Safety:** Both `/live` and `/scorecard` must return `Cache-Control: private, no-store` so no teammate stats can leak across cached browser/CDN payloads if a session expires or switches accounts.
- **Cricket Scorecard Aggregation:** Aggregate from non-deleted `deliveries` (`is_deleted = false`): legal balls (`normal`, `bye`, `leg_bye`) count toward batter balls faced and bowler overs (`X.Y`); `wide` does not count as batter balls faced; bat runs on `no_ball` credit the batter while the penalty credits bowler extras; `retired_hurt` does not increment `totalWickets` or count as a batter dismissal.
- **Out of Scope (Next Slice):** Team/player career analytics, phase-wise SR/Economy breakdowns, over-by-over run-rate worm, and last-*N*-matches form trends (`FEAT-05`).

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
| `TASK-01` | Contracts | Live Scoreboard & Privacy-Enforced Scorecard DTOs | `COMPLETED` |
| `TASK-02` | Services | Live Scoreboard, Scorecard Aggregation & Privacy Projection Service | `COMPLETED` |
| `TASK-03` | API Routes | `GET /live` and `GET /scorecard` Endpoints with `no-store` Headers | `COMPLETED` |
| `TASK-04` | Client State | Typed Fetcher & 4s Smart-Polling Scoreboard/Scorecard Hooks | `COMPLETED` |
| `TASK-05` | UI Views | Match Scoreboard & Scorecard Page, Tabs & Empty/Loading/Error States | `COMPLETED` |
| `TASK-06` | Verification | Dedicated Unit Tests (Privacy Filtering, Cricket Math, Cache/Auth) & Build | `COMPLETED` |

---

### `TASK-01` [Contracts]: Live Scoreboard & Privacy-Enforced Scorecard DTOs
- **Spec Ref:** [`docs/api/matches.md`](../api/matches.md), [`docs/api/README.md`](../api/README.md)
- **Declared Target Files:**
  - `src/lib/validators/scoreboard.ts`
- **Goal:** Define Zod schemas and inferred TypeScript DTOs for `GET /live` (team totals, overs, run rate, target, recent balls, and optional `coach`/`scorer`-only active batter/bowler lines) and `GET /scorecard` (innings totals, extras breakdown, `isFilteredForPlayer` flag, and batting/bowling/fielding stat lines).
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-02` [Services]: Live Scoreboard, Scorecard Aggregation & Privacy Projection Service
- **Spec Ref:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md), [`docs/api/matches.md`](../api/matches.md)
- **Declared Target Files:**
  - `src/lib/services/scoreboard.service.ts`
- **Goal:** Implement `getLiveScoreboard` and `getMatchScorecard` with team membership guards, accurate cricket delivery aggregation (extras, overs `X.Y`, SR, economy, `retired_hurt`, fielding credits), and strict server-side projection stripping individual/teammate/placeholder lines when `caller.role === 'player'`.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-03` [API Routes]: `GET /live` and `GET /scorecard` Endpoints with `no-store` Headers
- **Spec Ref:** [`docs/api/matches.md`](../api/matches.md), [`docs/api/README.md`](../api/README.md)
- **Declared Target Files:**
  - `src/app/api/v1/matches/[matchId]/live/route.ts`
  - `src/app/api/v1/matches/[matchId]/scorecard/route.ts`
- **Goal:** Wire `GET /api/v1/matches/[matchId]/live` and `GET /api/v1/matches/[matchId]/scorecard` with Better Auth session checks, uniform `{ data }` / `{ error }` JSON envelopes, and `Cache-Control: private, no-store` response headers.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-04` [Client State]: Typed Fetcher & 4s Smart-Polling Scoreboard/Scorecard Hooks
- **Spec Ref:** [`docs/api/matches.md`](../api/matches.md), [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)
- **Declared Target Files:**
  - `src/lib/api-client.ts`
  - `src/hooks/use-scoreboard.ts`
- **Goal:** Add typed `getLiveScoreboard` and `getMatchScorecard` methods to `api-client.ts` and build `useLiveScoreboard` / `useMatchScorecard` hooks with 4-second smart polling while `status === 'live'` (automatically pausing when the browser tab is hidden or the match completes).
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-05` [UI Views]: Match Scoreboard & Scorecard Page, Tabs & Empty/Loading/Error States
- **Spec Ref:** [`docs/PRD.md`](../PRD.md) *(FEAT-04)*, [`docs/api/matches.md`](../api/matches.md)
- **Declared Target Files:**
  - `src/app/(dashboard)/teams/[teamId]/matches/[matchId]/page.tsx`
  - `src/components/matches/live-scoreboard.tsx`
  - `src/components/matches/match-scorecard.tsx`
  - `src/components/matches/match-list.tsx`
- **Goal:** Build the mobile-first `/teams/[teamId]/matches/[matchId]` page with **Live Scoreboard** and **Scorecard** tabs, skeleton loading, `"Match hasn't started yet"` scheduled empty state, privacy-aware player notice, inline error banner, and a **View Match** link on `match-list.tsx`.
- **Verification Command:** `pnpm typecheck && pnpm lint && pnpm build`
- **Status:** `COMPLETED`

### `TASK-06` [Verification]: Dedicated Unit Tests (Privacy Filtering, Cricket Math, Cache/Auth) & Build
- **Spec Ref:** [`docs/PRD.md`](../PRD.md) *(FEAT-04 Acceptance Criteria)*
- **Declared Target Files:**
  - `tests/scoreboard-privacy.test.ts`
- **Goal:** Verify server-side `player` privacy filtering on both `/live` and `/scorecard` (including hiding external opponent placeholders), full visibility for `coach`/`scorer`, cricket batting/bowling/fielding/extras math, `401`/`403` membership guards, and full production build health.
- **Verification Command:** `pnpm test && pnpm build`
- **Status:** `COMPLETED`

---

## 5. Where We Ended & Continuity Notes
*(Filled by `implement` once all tasks are complete)*

- **Final Status:** `Completed` (`2026-12-22`)
- **Files Modified / Created:**
  - `src/lib/validators/scoreboard.ts`
  - `src/lib/services/scoreboard.service.ts`
  - `src/app/api/v1/matches/[matchId]/live/route.ts`, `src/app/api/v1/matches/[matchId]/scorecard/route.ts`
  - `src/lib/api-client.ts`, `src/hooks/use-scoreboard.ts`
  - `src/app/(dashboard)/teams/[teamId]/matches/[matchId]/page.tsx`, `src/components/matches/live-scoreboard.tsx`, `src/components/matches/match-scorecard.tsx`, `src/components/matches/match-list.tsx`
  - `tests/scoreboard-privacy.test.ts`
- **Known Limitations / Deferred to Future Slices:**
  - Team/player career analytics, phase-wise SR/Economy breakdowns, over-by-over run-rate worm, and last-*N*-matches form trends (`FEAT-05`).
- **Recommended Next Slice:** `[005-cricket-analytics-dashboard.md](./005-cricket-analytics-dashboard.md)` (`FEAT-05`)
