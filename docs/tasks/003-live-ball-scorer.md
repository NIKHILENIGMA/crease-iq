# Slice `003`: Mobile-First Live Ball-by-Ball Scorer & Offline Sync (`FEAT-03`)

- **Feature ID:** `FEAT-03`
- **Phase / Priority:** `Phase 1: MVP Core / P0`
- **Status:** `Completed` *(`implement` sets `In Progress` when TASK-01 starts and `Completed` when all tasks are `COMPLETED`)*
- **Derived From:** [`docs/PRD.md`](../PRD.md), [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)
- **Started:** `2026-12-22`
- **Completed:** `2026-12-22`

---

## 1. What We Are Building (Human Overview)
Scorers and Coaches can score live matches ball-by-ball from a one-thumb mobile interface, even when ground connectivity drops. Deliveries (runs `0–6`, extras, wickets with fielding credits, and `retired_hurt`) save locally in `IndexedDB` first, update striker/non-striker rotation and totals immediately, and sync idempotently in sequence when online. Innings transition automatically when overs or wickets are exhausted (with a manual **End Innings** control), and only Coaches can edit the last delivery or end/abandon a match early.

### User Flow
1. Scorer or Coach opens a `live` match from `/teams/[teamId]/matches` and enters `/teams/[teamId]/matches/[matchId]/score`.
2. Scorer selects the opening striker, non-striker, and bowler (or resumes from the latest active innings state), then taps one-thumb controls for `0–6` runs, extras (`wide`, `no_ball`, `bye`, `leg_bye`), strike swap, or opens a compact bottom-sheet/modal for Wicket / Retire Hurt (dismissal type, optional fielder, next batter).
3. Every ball is written to the local `IndexedDB` queue with a `clientEventId` and `sequenceNumber` before dispatch; a sticky **Sync Status** pill shows `Synced`, `Syncing`, or `Offline (N queued)`.
4. Tapping **Undo** pops the latest unsynced local ball if any are queued offline, or calls `POST /undo` online; when Innings 1 ends (auto-detected on overs/wickets or via manual **End Innings**), scoring switches to Innings 2, and Coaches can also edit the last delivery via `PATCH /last-delivery`.

---

## 2. Deep-Dive Spec References
*(Read only the spec needed for the active task—do not duplicate their contents here.)*

- **Data Model & Schema:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md) *(Enums: `extra_type`, `wicket_type`; Tables: `deliveries`, `innings`, `match_squads`, `matches`)*
- **API Contracts:** [`docs/api/scoring.md`](../api/scoring.md), [`docs/api/README.md`](../api/README.md)

---

## 3. Key Business Rules & Scope Boundary
- **Permissions / RBAC:** `coach` and `scorer` can hydrate scorer state, sync deliveries, undo, and manually complete an innings. Only `coach` can edit the last delivery (`PATCH /last-delivery`) or end/abandon a match early (`403` for `scorer` and `player`).
- **Cricket Scoring & Legal-Ball Rules:** Normal balls, `bye`, and `leg_bye` increment `legal_balls` and batter balls faced (`bye`/`leg_bye` do not credit batter runs). `wide` and `no_ball` do not increment `legal_balls` (`wide` does not credit batter balls faced; bat runs on `no_ball` credit batter). `retired_hurt` does not increment `total_wickets`.
- **Offline Idempotency & Undo:** Server ingestion runs inside a Postgres transaction using `ON CONFLICT (client_event_id) DO NOTHING` and updates `innings` cached totals (`total_runs`, `total_wickets`, `legal_balls`) only for newly inserted deliveries. Offline Undo pops the latest unsynced `IndexedDB` item; online Undo soft-deletes (`is_deleted = true`) the highest active `sequence_number` delivery and recalculates totals.
- **Innings Lifecycle:** Server auto-marks an innings `is_completed = true` when `legal_balls >= overs_limit * 6` or `total_wickets >= side_squad_count - 1`, and also exposes a manual **End Innings** endpoint for Scorer/Coach.
- **Out of Scope (Next Slices):** Live scoreboard polling & privacy-filtered scorecard for Players (`FEAT-04`), and role-restricted analytics/worms (`FEAT-05`).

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
| `TASK-01` | Data Layer | Deliveries Schema, Enums & Migration | `COMPLETED` |
| `TASK-02` | Contracts | Delivery Sync, Undo & Last-Delivery Zod Schemas | `COMPLETED` |
| `TASK-03` | Services | Scoring Rules, Idempotent Sync, Undo & Innings Service | `COMPLETED` |
| `TASK-04` | API Routes | Scorer State, Sync, Undo, Last-Delivery & Complete Innings Routes | `COMPLETED` |
| `TASK-05` | Client State | IndexedDB Delivery Queue, Sync Worker & Scorer Hooks | `COMPLETED` |
| `TASK-06` | UI Views | Mobile-First Live Scorer, Wicket Sheet & Sync Status Pill | `COMPLETED` |
| `TASK-07` | Verification | Dedicated Unit Tests (Cricket Rules, Idempotency, Undo, RBAC) & Build | `COMPLETED` |

---

### `TASK-01` [Data Layer]: Deliveries Schema, Enums & Migration
- **Spec Ref:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md)
- **Declared Target Files:**
  - `src/db/schema/deliveries.ts`
  - `src/db/schema/index.ts`
  - `src/db/migrations/*`
- **Goal:** Define `extra_type` and `wicket_type` enums plus the `deliveries` table (unique `client_event_id` and `(innings_id, sequence_number)`, soft-delete `is_deleted`, and `match_squads` foreign keys), then generate the Drizzle SQL migration (`--name=add_deliveries`).
- **Verification Command:** `pnpm db:generate -- --name=add_deliveries && pnpm typecheck`
- **Status:** `COMPLETED`

### `TASK-02` [Contracts]: Delivery Sync, Undo & Last-Delivery Zod Schemas
- **Spec Ref:** [`docs/api/scoring.md`](../api/scoring.md), [`docs/api/README.md`](../api/README.md)
- **Declared Target Files:**
  - `src/lib/validators/scoring.ts`
- **Goal:** Define Zod schemas and inferred DTOs for batch delivery sync (`POST .../deliveries/sync`), last-delivery correction (`PATCH .../last-delivery`), innings completion, and legal-delivery / wicket validation rules.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-03` [Services]: Scoring Rules, Idempotent Sync, Undo & Innings Service
- **Spec Ref:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md), [`docs/api/scoring.md`](../api/scoring.md)
- **Declared Target Files:**
  - `src/lib/services/scoring.service.ts`
- **Goal:** Implement `coach`/`scorer`-guarded scorer-state hydration, transactional idempotent delivery sync (`ON CONFLICT (client_event_id) DO NOTHING` + `innings` total recalculation + auto-complete check), soft-delete undo, manual innings completion, and `coach`-only last-delivery edits.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-04` [API Routes]: Scorer State, Sync, Undo, Last-Delivery & Complete Innings Routes
- **Spec Ref:** [`docs/api/scoring.md`](../api/scoring.md), [`docs/api/README.md`](../api/README.md)
- **Declared Target Files:**
  - `src/app/api/v1/matches/[matchId]/scorer-state/route.ts`
  - `src/app/api/v1/matches/[matchId]/innings/[inningsId]/deliveries/sync/route.ts`
  - `src/app/api/v1/matches/[matchId]/innings/[inningsId]/undo/route.ts`
  - `src/app/api/v1/matches/[matchId]/innings/[inningsId]/last-delivery/route.ts`
  - `src/app/api/v1/matches/[matchId]/innings/[inningsId]/complete/route.ts`
- **Goal:** Wire the scorer hydration, batch sync, undo, Coach-only last-delivery edit, and innings-completion endpoints with session/RBAC guards, Zod validation, and uniform `{ data }` / `{ error }` JSON envelopes.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-05` [Client State]: IndexedDB Delivery Queue, Sync Worker & Scorer Hooks
- **Spec Ref:** [`docs/api/scoring.md`](../api/scoring.md), [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)
- **Declared Target Files:**
  - `src/lib/offline/delivery-queue.ts`
  - `src/lib/api-client.ts`
  - `src/hooks/use-scorer.ts`
- **Goal:** Build the `IndexedDB` local delivery queue (with monotonic sequence numbers and offline Undo pop), online auto-sync worker, typed `api-client.ts` scoring methods, and `useScorer` hook managing optimistic state, strike rotation, and sync status.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-06` [UI Views]: Mobile-First Live Scorer, Wicket Sheet & Sync Status Pill
- **Spec Ref:** [`docs/PRD.md`](../PRD.md) *(FEAT-03)*, [`docs/api/scoring.md`](../api/scoring.md)
- **Declared Target Files:**
  - `src/app/(dashboard)/teams/[teamId]/matches/[matchId]/score/page.tsx`
  - `src/components/scorer/live-scorer.tsx`
  - `src/components/scorer/wicket-sheet.tsx`
  - `src/components/scorer/last-delivery-editor.tsx`
  - `src/components/matches/match-list.tsx`
- **Goal:** Build the one-thumb mobile scorer (`0–6` runs, extras, strike swap, undo, sticky Sync Status pill, Wicket/Retire-Hurt sheet, End Innings control, and Coach-only last-delivery editor) plus a **Score Match** link on `match-list.tsx` for `live` matches.
- **Verification Command:** `pnpm typecheck && pnpm lint && pnpm build`
- **Status:** `COMPLETED`

### `TASK-07` [Verification]: Dedicated Unit Tests (Cricket Rules, Idempotency, Undo, RBAC) & Build
- **Spec Ref:** [`docs/PRD.md`](../PRD.md) *(FEAT-03 Acceptance Criteria)*
- **Declared Target Files:**
  - `tests/scoring-sync.test.ts`
- **Goal:** Verify legal-ball vs. wide/no-ball/bye/leg-bye math, `retired_hurt` wicket exclusion, idempotent duplicate `clientEventId` handling, undo total recalculation, and `coach`-only last-delivery RBAC in Vitest, followed by a full production build.
- **Verification Command:** `pnpm test && pnpm build`
- **Status:** `COMPLETED`

---

## 5. Where We Ended & Continuity Notes
*(Filled by `implement` once all tasks are complete)*

- **Final Status:** `Completed` (`2026-12-22`)
- **Files Modified / Created:**
  - `src/db/schema/deliveries.ts`, `src/db/schema/index.ts`, `src/db/migrations/0003_add_deliveries.sql`
  - `src/lib/validators/scoring.ts`
  - `src/lib/services/scoring.service.ts`
  - `src/app/api/v1/matches/[matchId]/scorer-state/route.ts`, `src/app/api/v1/matches/[matchId]/innings/[inningsId]/deliveries/sync/route.ts`, `src/app/api/v1/matches/[matchId]/innings/[inningsId]/undo/route.ts`, `src/app/api/v1/matches/[matchId]/innings/[inningsId]/last-delivery/route.ts`, `src/app/api/v1/matches/[matchId]/innings/[inningsId]/complete/route.ts`
  - `src/lib/offline/delivery-queue.ts`, `src/lib/api-client.ts`, `src/hooks/use-scorer.ts`
  - `src/app/(dashboard)/teams/[teamId]/matches/[matchId]/score/page.tsx`, `src/components/scorer/live-scorer.tsx`, `src/components/scorer/wicket-sheet.tsx`, `src/components/scorer/last-delivery-editor.tsx`, `src/components/matches/match-list.tsx`
  - `tests/scoring-sync.test.ts`
- **Known Limitations / Deferred to Future Slices:**
  - Live scoreboard polling & privacy-filtered scorecard (`FEAT-04`); role-restricted analytics & run-rate worms (`FEAT-05`).
- **Recommended Next Slice:** `[004-live-scoreboard-scorecard.md](./004-live-scoreboard-scorecard.md)` (`FEAT-04`)
