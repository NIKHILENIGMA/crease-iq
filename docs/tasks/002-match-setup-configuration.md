# Slice `002`: Match Setup & Flexible Format Configuration (`FEAT-02`)

- **Feature ID:** `FEAT-02`
- **Phase / Priority:** `Phase 1: MVP Core / P0`
- **Status:** `Completed`
- **Derived From:** [`docs/PRD.md`](../PRD.md), [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)
- **Started:** `2026-12-22`
- **Completed:** `2026-12-22`

---

## 1. What We Are Building (Human Overview)
Coaches can configure cricket matches for their team with flexible over limits (5, 10, 20, 50, or custom), custom contiguous over-phase boundaries, and flexible playing squads (e.g., 9, 10, 11+ players) in either **External Opponent** mode (roster vs. placeholder opponent names) or **Intra-Squad Practice** mode (two disjoint internal sides). Team members can view the team's match list, and Coaches can transition a `scheduled` match to `live` (initializing both innings) or mark it `completed` / `abandoned`.

### User Flow
1. Team member opens `/teams/[teamId]/matches` to view scheduled, live, and completed matches (with loading skeletons and an empty-state CTA for Coaches).
2. Coach opens `/teams/[teamId]/matches/new`, picks `external` or `intra_squad`, sets `oversLimit` (with quick presets or custom) and optional custom phases (defaulting to a single `1..oversLimit` phase if uncustomized).
3. Coach assigns the playing squad (minimum 2 players per side; disjoint `squad_a` / `squad_b` in `intra_squad` mode, or `home` roster + `away` placeholder names in `external` mode) and saves the `scheduled` match.
4. Coach starts the match (`scheduled` ➔ `live`), which transactionally initializes `innings` 1 and 2 so scoring (`FEAT-03`) can begin.

---

## 2. Deep-Dive Spec References
*(Read only the spec needed for the active task—do not duplicate their contents here.)*

- **Data Model & Schema:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md) *(Enums: `match_type`, `match_status`, `innings_side`; Tables: `matches`, `match_phases`, `match_squads`, `innings`)*
- **API Contracts:** [`docs/api/matches.md`](../api/matches.md), [`docs/api/README.md`](../api/README.md)

---

## 3. Key Business Rules & Scope Boundary
- **Permissions / RBAC:** Only `coach` can create matches (`POST /api/v1/teams/:teamId/matches`) and update match status (`PATCH /api/v1/matches/:matchId/status`). Any team member (`coach`, `scorer`, `player`) can list team matches (`GET /api/v1/teams/:teamId/matches`).
- **Custom Phases:** Phases must be contiguous (`1..oversLimit`) without gaps or overlaps. If omitted, the backend defaults to a single phase covering `1..oversLimit`.
- **Squad & Mode Rules:** Minimum 2 players per side. In `external` mode, `homeSquad` references active team `player_profiles` and `awaySquad` uses `placeholderName`. In `intra_squad` mode, both `squadA` and `squadB` reference team `player_profiles` and a player cannot appear on both sides.
- **Status & Innings Lifecycle:** Transitioning `scheduled` ➔ `live` transactionally creates `innings` 1 and 2 (if not already created). Invalid status transitions return `422`.
- **Out of Scope (Next Slices):** Ball-by-ball live scoring & offline sync (`FEAT-03`), live scoreboard polling & privacy-filtered scorecard (`FEAT-04`), and analytics (`FEAT-05`).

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
| `TASK-01` | Data Layer | Matches, Phases, Squads & Innings Schema + Migration | `COMPLETED` |
| `TASK-02` | Contracts | Match Creation, Phase, Squad & Status Zod Schemas | `COMPLETED` |
| `TASK-03` | Services | Match Creation, Listing & Status Transition Services | `COMPLETED` |
| `TASK-04` | API Routes | `/api/v1/teams/[teamId]/matches` & `/api/v1/matches/[matchId]/status` | `COMPLETED` |
| `TASK-05` | Client State | Match API Client Methods & TanStack Query Hooks | `COMPLETED` |
| `TASK-06` | UI Views | Match List, Match Setup Wizard & Status Controls | `COMPLETED` |
| `TASK-07` | Verification | Dedicated Unit Tests (Phases, Squads, Transitions) & Build Check | `COMPLETED` |

---

### `TASK-01` [Data Layer]: Matches, Phases, Squads & Innings Schema + Migration
- **Spec Ref:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md)
- **Declared Target Files:**
  - `src/db/schema/matches.ts`
  - `src/db/schema/index.ts`
  - `src/db/migrations/*`
- **Goal:** Define `match_type`, `match_status`, and `innings_side` enums plus `matches`, `match_phases`, `match_squads`, and `innings` tables with constraints and indexes, then generate the Drizzle SQL migration (`--name=add_matches`).
- **Verification Command:** `pnpm db:generate -- --name=add_matches && pnpm typecheck`
- **Status:** `COMPLETED`

### `TASK-02` [Contracts]: Match Creation, Phase, Squad & Status Zod Schemas
- **Spec Ref:** [`docs/api/matches.md`](../api/matches.md), [`docs/api/README.md`](../api/README.md)
- **Declared Target Files:**
  - `src/lib/validators/matches.ts`
- **Goal:** Define Zod schemas and inferred DTOs for `POST /teams/:teamId/matches` (contiguous `1..oversLimit` phase validation, min 2 players/side, disjoint `intra_squad` validation, default single-phase handling) and `PATCH /matches/:matchId/status`.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-03` [Services]: Match Creation, Listing & Status Transition Services
- **Spec Ref:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md), [`docs/api/matches.md`](../api/matches.md)
- **Declared Target Files:**
  - `src/lib/services/match.service.ts`
- **Goal:** Implement `coach`-guarded transactional match creation (inserting `matches`, `match_phases`, and `match_squads` after verifying `playerProfileId`s belong to the team), team match listing for members, and `coach`-guarded status transitions (`scheduled` ➔ `live` creating `innings` 1 & 2).
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-04` [API Routes]: `/api/v1/teams/[teamId]/matches` & `/api/v1/matches/[matchId]/status`
- **Spec Ref:** [`docs/api/matches.md`](../api/matches.md), [`docs/api/README.md`](../api/README.md)
- **Declared Target Files:**
  - `src/app/api/v1/teams/[teamId]/matches/route.ts`
  - `src/app/api/v1/matches/[matchId]/status/route.ts`
- **Goal:** Wire `GET` & `POST` `/api/v1/teams/[teamId]/matches` and `PATCH` `/api/v1/matches/[matchId]/status` with session guards, RBAC checks, Zod validation, and uniform `{ data }` / `{ error }` JSON responses.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-05` [Client State]: Match API Client Methods & TanStack Query Hooks
- **Spec Ref:** [`docs/api/matches.md`](../api/matches.md)
- **Declared Target Files:**
  - `src/lib/api-client.ts`
  - `src/hooks/use-matches.ts`
- **Goal:** Add typed match fetchers and TanStack Query hooks (`useTeamMatches`, `useCreateMatch`, `useUpdateMatchStatus`) with query cache invalidation.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-06` [UI Views]: Match List, Match Setup Wizard & Status Controls
- **Spec Ref:** [`docs/PRD.md`](../PRD.md) *(FEAT-02)*, [`docs/api/matches.md`](../api/matches.md)
- **Declared Target Files:**
  - `src/app/(dashboard)/teams/[teamId]/matches/page.tsx`
  - `src/app/(dashboard)/teams/[teamId]/matches/new/page.tsx`
  - `src/components/matches/match-list.tsx`
  - `src/components/matches/match-setup-form.tsx`
- **Goal:** Build mobile-first match list (with loading skeletons, empty-state CTA, and Coach start/complete/abandon controls) and match setup form (overs presets/custom, contiguous phase builder, external/intra-squad mode, squad picker, and inline validation errors).
- **Verification Command:** `pnpm typecheck && pnpm lint && pnpm build`
- **Status:** `COMPLETED`

### `TASK-07` [Verification]: Dedicated Unit Tests (Phases, Squads, Transitions) & Build Check
- **Spec Ref:** [`docs/PRD.md`](../PRD.md) *(FEAT-02 Acceptance Criteria)*
- **Declared Target Files:**
  - `tests/matches-setup.test.ts`
- **Goal:** Verify contiguous phase validation, default single-phase fallback, disjoint `intra_squad` / min-2-player squad rules, and valid/invalid match status transitions in a dedicated Vitest suite plus full production build.
- **Verification Command:** `pnpm test && pnpm build`
- **Status:** `COMPLETED`

---

## 5. Where We Ended & Continuity Notes
*(Filled by `implement` once all tasks are complete)*

- **Final Status:** `Completed` (`2026-12-22`)
- **Files Modified / Created:**
  - `src/db/schema/matches.ts`, `src/db/schema/index.ts`, `src/db/migrations/0002_add_matches.sql`
  - `src/lib/validators/matches.ts`
  - `src/lib/services/match.service.ts`
  - `src/app/api/v1/teams/[teamId]/matches/route.ts`, `src/app/api/v1/matches/[matchId]/status/route.ts`
  - `src/lib/api-client.ts`, `src/hooks/use-matches.ts`
  - `src/app/(dashboard)/teams/[teamId]/matches/page.tsx`, `src/app/(dashboard)/teams/[teamId]/matches/new/page.tsx`, `src/components/matches/match-list.tsx`, `src/components/matches/match-setup-form.tsx`
  - `tests/matches-setup.test.ts`
- **Known Limitations / Deferred to Future Slices:**
  - Live ball-by-ball scoring & offline IndexedDB sync (`FEAT-03`); live scoreboard & privacy-filtered scorecard (`FEAT-04`); analytics (`FEAT-05`).
- **Recommended Next Slice:** `003-live-ball-scorer.md` (`FEAT-03`)
