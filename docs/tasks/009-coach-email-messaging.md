# Slice `009`: Coach-to-Player Email Messaging (`FEAT-09`)

- **Feature ID:** `FEAT-09`

- **Feature ID:** `FEAT-11`
- **Phase / Priority:** `Phase 1.5: Pre-Launch Polish / P0`
- **Status:** `Completed`
- **Started:** 2026-12-30
- **Completed:** 2026-12-31
- **Derived From:** [`docs/PRD.md`](../PRD.md), [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md)

---

## 1. What We Are Building (Human Overview)
A Coach-only one-way (`no-reply`) email messaging workflow powered by Resend:
1. A dedicated **Team Messaging** section (plus a quick **Message** button on individual roster player cards) where the Coach enters **Subject** and **Message**, picks **All Players** or specific recipients in a dialog, and clicks **Send**.
2. Recipients who opted out of email notifications in `/settings` (`emailNotificationsEnabled = false`) are automatically skipped.
3. Every send is recorded in `team_email_logs` so the Coach can inspect per-team sent history.

---

## 2. Deep-Dive Spec References
- **Data Model & Schema:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md) (`team_email_logs`, `users.email_notifications_enabled`)
- **API Contracts:** [`docs/api/teams.md`](../api/teams.md) (`GET`/`POST /api/v1/teams/:teamId/emails`)

---

## 3. Cohesive Execution Plan (Layer by Layer)

| Task | Layer | Title | Status |
|---|---|---|---|
| `TASK-01` | Schema & Contracts | `team_email_logs` Table (`src/db/schema/teams.ts`) + Migration + Zod Schemas | `COMPLETED` |
| `TASK-02` | Service & API | `email.service.ts` (Resend + Opt-Out Filter + Log) & `/emails` Route | `COMPLETED` |
| `TASK-03` | Client State | `api-client.ts` Helpers & `src/hooks/use-team-emails.ts` | `COMPLETED` |
| `TASK-04` | UI Views | Messaging Composer + Recipient Picker Dialog + Sent History & Quick-Message in Roster | `COMPLETED` |
| `TASK-05` | Verification | Unit Tests (`tests/team-emails.test.ts`), `typecheck`, `lint`, `build` | `COMPLETED` |

---

### `TASK-01` [Schema & Contracts]: `team_email_logs` Table + Migration + Zod Schemas
- **Spec Ref:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md), [`docs/api/teams.md`](../api/teams.md)
- **Declared Target Files:**
  - `src/db/schema/teams.ts`
  - `src/lib/validators/emails.ts`
- **Goal:** Add `teamEmailLogs` Drizzle table, generate migration, and define `sendTeamEmailSchema` (`subject`, `body`, `recipientUserIds`).
- **Verification Command:** `pnpm db:generate -- --name=add_team_email_logs && pnpm typecheck`
- **Status:** `COMPLETED`

### `TASK-02` [Service & API]: Resend Email Service & `/emails` Route
- **Spec Ref:** [`docs/api/teams.md`](../api/teams.md)
- **Declared Target Files:**
  - `src/lib/services/email.service.ts`
  - `src/app/api/v1/teams/[teamId]/emails/route.ts`
- **Goal:** Implement `sendTeamEmail` (one-way `no-reply` via `resend`, filtering `emailNotificationsEnabled = true`, logging to `team_email_logs`) and `listTeamEmailLogs` (Coach-only).
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-03` [Client State]: Typed Email Fetchers & React Query Hooks
- **Spec Ref:** [`docs/api/teams.md`](../api/teams.md)
- **Declared Target Files:**
  - `src/lib/api-client.ts`
  - `src/hooks/use-team-emails.ts`
- **Goal:** Add `fetchTeamEmailLogs` / `sendTeamEmail` and React Query hooks.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-04` [UI Views]: Messaging Section, Recipient Dialog & Roster Quick-Message
- **Spec Ref:** [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md)
- **Declared Target Files:**
  - `src/components/teams/team-messaging-panel.tsx`
  - `src/components/teams/roster-manager.tsx`
- **Goal:** Add dedicated Coach-only **Team Messaging** section (Subject + Message + Select All / Pick Players dialog + Sent History list) and quick **Message** button on each roster player card.
- **Verification Command:** `pnpm typecheck && pnpm lint && pnpm build`
- **Status:** `COMPLETED`

### `TASK-05` [Verification]: Email Messaging Unit Tests & Full Suite Check
- **Spec Ref:** [`docs/rules/testing-integrity.md`](../rules/testing-integrity.md)
- **Declared Target Files:**
  - `tests/team-emails.test.ts`
- **Goal:** Verify Coach-only RBAC, `emailNotificationsEnabled` opt-out filtering, and `team_email_logs` persistence (with Resend mocked).
- **Verification Command:** `pnpm typecheck && pnpm lint && pnpm test && pnpm build`
- **Status:** `COMPLETED`

---

## 6. Where We Ended & Continuity Notes
- **Branch:** `feat/coach-email-messaging`
- **Implemented:**
  - `src/db/schema/teams.ts` + `src/db/migrations/0007_add_team_email_logs.sql`: `team_email_logs` table with `recipient_count >= 0` check and `(team_id, created_at DESC)` index.
  - `src/lib/validators/emails.ts`: `sendTeamEmailSchema` and DTO contracts.
  - `src/lib/services/email.service.ts` + `src/app/api/v1/teams/[teamId]/emails/route.ts`: Coach-only `listTeamEmailLogs` and `sendTeamEmail` (Resend one-way `no-reply` with `emailNotificationsEnabled` opt-out filtering).
  - `src/lib/api-client.ts` + `src/hooks/use-team-emails.ts`: Typed fetchers and React Query hooks.
  - `src/components/teams/team-messaging-panel.tsx` + `src/components/teams/roster-manager.tsx`: Coach-only Team Messaging composer, recipient picker dialog, sent history, and quick-message button on roster cards.
  - `tests/team-emails.test.ts`: 5 Vitest unit tests (51/51 total passing across 9 suites).
- **Operational Note:** Run `pnpm db:migrate` locally/production to apply `0007_add_team_email_logs.sql` and ensure `RESEND_API_KEY` / `RESEND_FROM_EMAIL` are configured before sending live emails.
