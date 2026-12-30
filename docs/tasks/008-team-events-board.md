# Slice `008`: Team Events & Match-Day Schedule Board (`FEAT-08`)

- **Feature ID:** `FEAT-08`

- **Feature ID:** `FEAT-10`
- **Phase / Priority:** `Phase 1.5: Pre-Launch Polish / P0`
- **Status:** `Completed`
- **Started:** `2026-12-30`
- **Completed:** `2026-12-30`
- **Derived From:** [`docs/PRD.md`](../PRD.md), [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md)

---

## 1. What We Are Building (Human Overview)
A dedicated **Events** tab in the left sidebar (`/teams/[teamId]/events`) where Coaches post upcoming match-day or practice events (`Title`, `Venue`, `Date & Time`), and all team members view the schedule in a clean, strictly read-only feed.

---

## 2. Deep-Dive Spec References
- **Data Model & Schema:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md) (`team_events`)
- **API Contracts:** [`docs/api/teams.md`](../api/teams.md) (`GET`/`POST /events`, `PATCH`/`DELETE /events/:eventId`)

---

## 3. Cohesive Execution Plan (Layer by Layer)

| Task | Layer | Title | Status |
|---|---|---|---|
| `TASK-01` | Schema & Contracts | `team_events` Table (`src/db/schema/teams.ts`) + Migration + Zod Schemas | `COMPLETED` |
| `TASK-02` | Service & API | `events.service.ts` + `/api/v1/teams/:teamId/events` & `[eventId]` Routes | `COMPLETED` |
| `TASK-03` | Client State | `api-client.ts` Helpers & `src/hooks/use-events.ts` | `COMPLETED` |
| `TASK-04` | UI Views | `/teams/[teamId]/events` Page, Event Dialog & Sidebar **Events** Link | `COMPLETED` |
| `TASK-05` | Verification | Unit Tests (`tests/team-events.test.ts`), `typecheck`, `lint`, `build` | `COMPLETED` |

---

### `TASK-01` [Schema & Contracts]: `team_events` Table + Migration + Zod Schemas
- **Spec Ref:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md), [`docs/api/teams.md`](../api/teams.md)
- **Declared Target Files:**
  - `src/db/schema/teams.ts`
  - `src/lib/validators/events.ts`
- **Goal:** Add `teamEvents` Drizzle table (`id`, `teamId`, `title`, `venue`, `eventAt`, `createdBy`, `createdAt`, `updatedAt`), generate migration, and define `createEventSchema` / `updateEventSchema`.
- **Verification Command:** `pnpm db:generate -- --name=add_team_events && pnpm typecheck`
- **Status:** `COMPLETED`

### `TASK-02` [Service & API]: Events Service & CRUD Route Handlers
- **Spec Ref:** [`docs/api/teams.md`](../api/teams.md)
- **Declared Target Files:**
  - `src/lib/services/events.service.ts`
  - `src/app/api/v1/teams/[teamId]/events/route.ts`
  - `src/app/api/v1/teams/[teamId]/events/[eventId]/route.ts`
- **Goal:** Implement team-scoped `listTeamEvents`, `createTeamEvent`, `updateTeamEvent`, `deleteTeamEvent` (Coach-only writes, member-only reads).
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-03` [Client State]: Typed Events Fetchers & React Query Hooks
- **Spec Ref:** [`docs/api/teams.md`](../api/teams.md)
- **Declared Target Files:**
  - `src/lib/api-client.ts`
  - `src/hooks/use-events.ts`
- **Goal:** Add `fetchTeamEvents`, `createTeamEvent`, `updateTeamEvent`, `deleteTeamEvent` and React Query hooks.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-04` [UI Views]: `/teams/[teamId]/events` Page & Sidebar Link
- **Spec Ref:** [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md)
- **Declared Target Files:**
  - `src/app/(dashboard)/teams/[teamId]/events/page.tsx`
  - `src/components/events/events-board.tsx`
  - `src/components/layout/app-shell.tsx`
- **Goal:** Add **Events** link in `app-shell.tsx` sidebar, render Upcoming & Past event cards (`Title`, `Venue`, `Date & Time`), and Coach-only Create/Edit/Delete dialog.
- **Verification Command:** `pnpm typecheck && pnpm lint && pnpm build`
- **Status:** `COMPLETED`

### `TASK-05` [Verification]: Events Unit Tests & Full Suite Check
- **Spec Ref:** [`docs/rules/testing-integrity.md`](../rules/testing-integrity.md)
- **Declared Target Files:**
  - `tests/team-events.test.ts`
- **Goal:** Verify Zod validation, Coach-only write RBAC, and team isolation for events.
- **Verification Command:** `pnpm typecheck && pnpm lint && pnpm test && pnpm build`
- **Status:** `COMPLETED`

---

## 6. Where We Ended & Continuity Notes
- **Implemented:** `team_events` table + migration `0006_add_team_events.sql`, Zod schemas (`src/lib/validators/events.ts`), `events.service.ts` (`listTeamEvents`, `createTeamEvent`, `updateTeamEvent`, `deleteTeamEvent`), `/api/v1/teams/:teamId/events` & `[eventId]` routes, `useTeamEvents` / mutation hooks, `/teams/[teamId]/events` UI + **Events** sidebar link, and 5 unit tests in `tests/team-events.test.ts`.
- **Pending Environment Action:** Run `pnpm db:migrate` against your target Postgres database to apply `0006_add_team_events.sql`.
- **Next Slice:** `009` (`FEAT-09` — Coach-to-Player Email Messaging).
