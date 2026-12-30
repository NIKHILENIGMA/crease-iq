# Slice `007`: Coach Roster Removal & Match Soft-Delete (`FEAT-07`)

- **Feature ID:** `FEAT-07`

- **Feature ID:** `FEAT-09`
- **Phase / Priority:** `Phase 1.5: Pre-Launch Polish / P0`
- **Status:** `Completed`
- **Started:** `2026-12-30`
- **Completed:** `2026-12-30`
- **Derived From:** [`docs/PRD.md`](../PRD.md), [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md)

---

## 1. What We Are Building (Human Overview)
Two Coach-only lifecycle controls that keep teams and match schedules clean without breaking historical scorecards:
1. **Kick Player from Roster:** Coach removes a member from the team; team access is revoked immediately, `player_profiles.is_active` is set to `false` (preserving past match stats), and if the player rejoins later via invite link, their existing `player_profile` re-activates. Coach cannot kick themselves.
2. **Soft-Delete Match:** Coach can soft-delete (`matches.deleted_at`) `scheduled`, `completed`, or `abandoned` matches (`live` matches cannot be deleted). Soft-deleted matches are excluded from match lists, scoreboards, and analytics while remaining recoverable in Postgres.

---

## 2. Deep-Dive Spec References
- **Data Model & Schema:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md) (`matches.deleted_at`, `player_profiles.is_active`, `member`)
- **API Contracts:** [`docs/api/teams.md`](../api/teams.md), [`docs/api/matches.md`](../api/matches.md)

---

## 3. Cohesive Execution Plan (Layer by Layer)

| Task | Layer | Title | Status |
|---|---|---|---|
| `TASK-01` | Schema & Migration | Add `deletedAt` to `matches` (`src/db/schema/matches.ts`) + Migration | `COMPLETED` |
| `TASK-02` | Services (Roster) | `kickTeamMember` + Re-Activate Existing `player_profile` on Invite Accept | `COMPLETED` |
| `TASK-03` | Services (Matches) | `softDeleteMatch` + Exclude `deletedAt IS NOT NULL` Across Match/Scorer/Analytics Queries | `COMPLETED` |
| `TASK-04` | API Routes | `DELETE /api/v1/teams/:teamId/members/:memberId` & `DELETE /api/v1/matches/:matchId` | `COMPLETED` |
| `TASK-05` | UI Views | Kick Action + Confirmation Dialog in `roster-manager.tsx` & Delete Match in `match-list.tsx` | `COMPLETED` |
| `TASK-06` | Verification | Unit Tests (`tests/admin-controls.test.ts`), `typecheck`, `lint`, `build` | `COMPLETED` |

---

### `TASK-01` [Schema & Migration]: Add `deletedAt` to `matches` + Migration
- **Spec Ref:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md)
- **Declared Target Files:**
  - `src/db/schema/matches.ts`
- **Goal:** Add `deletedAt: timestamp('deleted_at', { withTimezone: true })` and index on `(teamId, deletedAt)`, then generate & run migration.
- **Verification Command:** `pnpm db:generate -- --name=add_matches_deleted_at && pnpm typecheck`
- **Status:** `COMPLETED`

### `TASK-02` [Services (Roster)]: Kick Player & Re-Join Re-Activation
- **Spec Ref:** [`docs/api/teams.md`](../api/teams.md)
- **Declared Target Files:**
  - `src/lib/services/team.service.ts` *(or `invite.service.ts` where `acceptInvite` lives)*
- **Goal:** Implement `kickTeamMember(teamId, callerUserId, memberId)` (blocking self-kick, deleting `member`, setting `player_profiles.isActive = false`) and ensure `acceptTeamInvite` sets `isActive = true` when an existing `player_profile` is found.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-03` [Services (Matches)]: Soft-Delete Match & Query Filtering
- **Spec Ref:** [`docs/api/matches.md`](../api/matches.md)
- **Declared Target Files:**
  - `src/lib/services/match.service.ts`
  - `src/lib/services/scoreboard.service.ts`
  - `src/lib/services/analytics.service.ts`
- **Goal:** Implement `softDeleteMatch(matchId, callerUserId)` (422 `CONFLICT` if `status === 'live'`) and add `isNull(matches.deletedAt)` filters across match list, scoreboard, and analytics queries.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-04` [API Routes]: `DELETE` Member & `DELETE` Match Endpoints
- **Spec Ref:** [`docs/api/teams.md`](../api/teams.md), [`docs/api/matches.md`](../api/matches.md)
- **Declared Target Files:**
  - `src/app/api/v1/teams/[teamId]/members/[memberId]/route.ts`
  - `src/app/api/v1/matches/[matchId]/route.ts`
- **Goal:** Wire Coach-only `DELETE` route handlers with UUID validation, session checks, and standard `{ data }` / `{ error }` envelopes.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-05` [UI Views]: Roster Kick & Match Delete Confirmation Dialogs
- **Spec Ref:** [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md)
- **Declared Target Files:**
  - `src/lib/api-client.ts`
  - `src/components/teams/roster-manager.tsx`
  - `src/components/matches/match-list.tsx`
- **Goal:** Add `kickMember` and `deleteMatch` client helpers + hooks, Coach-only Kick button (hidden on self) with confirmation dialog in `roster-manager.tsx`, and Coach-only Delete Match button (disabled/hidden for `live` matches) in `match-list.tsx`.
- **Verification Command:** `pnpm typecheck && pnpm lint && pnpm build`
- **Status:** `COMPLETED`

### `TASK-06` [Verification]: Admin Controls Unit Tests & Full Suite Check
- **Spec Ref:** [`docs/rules/testing-integrity.md`](../rules/testing-integrity.md)
- **Declared Target Files:**
  - `tests/admin-controls.test.ts`
- **Goal:** Verify self-kick guard, `isActive` toggle & rejoin preservation, `live` match delete rejection, and `deletedAt` exclusion.
- **Verification Command:** `pnpm typecheck && pnpm lint && pnpm test && pnpm build`
- **Status:** `COMPLETED`

---

## 6. Where We Ended & Continuity Notes
- **Implemented:** `matches.deleted_at` + migration `0005_add_matches_deleted_at.sql`, `kickTeamMember` + invite `isActive = true` reactivation, `softDeleteMatch` + `isNull(matches.deletedAt)` query filters across match/scoreboard/analytics services, `DELETE /api/v1/teams/:teamId/members/:memberId` & `DELETE /api/v1/matches/:matchId`, confirmation dialogs in `roster-manager.tsx` & `match-list.tsx`, and 5 unit tests in `tests/admin-controls.test.ts`.
- **Pending Environment Action:** Run `pnpm db:migrate` against your target Postgres database to apply `0005_add_matches_deleted_at.sql`.
- **Next Slice:** `008` (`FEAT-08` — Team Events & Match-Day Schedule Board).
