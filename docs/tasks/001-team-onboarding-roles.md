# Slice `001`: Multi-Team Setup, Onboarding & Team Roles (`FEAT-01`)

- **Feature ID:** `FEAT-01`
- **Phase / Priority:** `Phase 1: MVP Core / P0`
- **Status:** `Completed`
- **Derived From:** [`docs/PRD.md`](../PRD.md), [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)
- **Started:** `2026-12-22`
- **Completed:** `2026-12-22`

---

## 1. What We Are Building (Human Overview)
Coaches can sign up with email and password, create one or multiple isolated cricket teams (with an optional logo uploaded directly to Cloudinary), build their roster by creating pre-scored player profiles, and onboard players via 7-day team join links or single-use player claim links. Coaches can also grant or revoke the independent `scorer` role for any team member at any time.

### User Flow
1. User opens `/signup` or `/login` (with `/forgot-password` via Resend) and authenticates via Better Auth.
2. Coach creates a team on `/teams` (name + optional Cloudinary logo) and switches between their teams.
3. Coach adds shadow player profiles on `/teams/[teamId]/roster`, generates a 7-day team join link or single-use player claim link, and manages member roles (`coach`, `scorer`, `player`).
4. Player opens `/join?token=...`, signs up or logs in if needed, accepts the invite/claim, and lands on their team page with `player` role.

---

## 2. Deep-Dive Spec References
*(Read only the spec needed for the active task—do not duplicate their contents here.)*

- **Data Model & Schema:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md) *(Tables: Better Auth core/org tables, `team_invite_links`, `player_profiles`, `player_claim_tokens`)*
- **API Contracts:** [`docs/api/teams.md`](../api/teams.md), [`docs/api/README.md`](../api/README.md)

---

## 3. Key Business Rules & Scope Boundary
- **Permissions / RBAC:** Any authenticated user can create a team (becoming `coach`). Only `coach` can add players, generate/revoke invites, or change member roles. Cannot demote the last remaining `coach` (`409`).
- **Invite & Claim Expiry:** Team join links expire in 7 days and can be revoked anytime. Player claim links expire in 7 days and are single-use (`used_at` enforced transactionally).
- **Duplicate Membership:** Accepting a join link when already a member of that team returns cleanly without duplicating `team_members`.
- **Out of Scope (Next Slice):** Match creation, custom phases, and playing squad selection (`FEAT-02`).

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
| `TASK-01` | Data Layer | Auth, Team, Player Profile & Invite Schema + Migration | `COMPLETED` |
| `TASK-02` | Contracts | Team, Player, Invite & Upload Zod Schemas | `COMPLETED` |
| `TASK-03` | Services | Better Auth Email Wiring, Team/Roster Services & Cloudinary Signer | `COMPLETED` |
| `TASK-04` | API Routes | Auth Catch-All & `/api/v1/teams/*` Endpoints | `COMPLETED` |
| `TASK-05` | Client State | Auth Client, Typed API Fetcher & Team/Roster Query Hooks | `COMPLETED` |
| `TASK-06` | UI Views | Auth Pages, Team Switcher, Roster/Role Manager & Join Flow | `COMPLETED` |
| `TASK-07` | Verification | Dedicated Unit Tests (Roles, Claim Links) & Build Check | `COMPLETED` |

---

### `TASK-01` [Data Layer]: Auth, Team, Player Profile & Invite Schema + Migration
- **Spec Ref:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md)
- **Declared Target Files:**
  - `src/db/schema/auth.ts`
  - `src/db/schema/teams.ts`
  - `src/db/schema/index.ts`
  - `src/db/migrations/*`
- **Goal:** Define Better Auth core/organization tables, `team_role` enum, `team_invite_links`, `player_profiles`, and `player_claim_tokens` with constraints and indexes, then generate the Drizzle SQL migration.
- **Verification Command:** `pnpm drizzle-kit generate && pnpm typecheck`
- **Status:** `COMPLETED`

### `TASK-02` [Contracts]: Team, Player, Invite & Upload Zod Schemas
- **Spec Ref:** [`docs/api/teams.md`](../api/teams.md), [`docs/api/README.md`](../api/README.md)
- **Declared Target Files:**
  - `src/lib/validators/teams.ts`
  - `src/lib/http/envelope.ts`
- **Goal:** Define shared `{ data }` / `{ error }` envelope helpers and Zod request/response schemas for teams, players, invites, role updates, and Cloudinary upload signatures.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-03` [Services]: Better Auth Email Wiring, Team/Roster Services & Cloudinary Signer
- **Spec Ref:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md), [`docs/api/teams.md`](../api/teams.md)
- **Declared Target Files:**
  - `src/lib/auth.ts`
  - `src/lib/services/team.service.ts`
  - `src/lib/services/invite.service.ts`
- **Goal:** Wire Resend password-reset emails into Better Auth, implement transactional team/player/role CRUD (protecting the last `coach`), 7-day invite/single-use claim acceptance, and Cloudinary signature generation.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-04` [API Routes]: Auth Catch-All & `/api/v1/teams/*` Endpoints
- **Spec Ref:** [`docs/api/teams.md`](../api/teams.md), [`docs/api/README.md`](../api/README.md)
- **Declared Target Files:**
  - `src/app/api/auth/[...all]/route.ts`
  - `src/app/api/v1/teams/route.ts`
  - `src/app/api/v1/teams/[teamId]/players/route.ts`
  - `src/app/api/v1/teams/[teamId]/invites/route.ts`
  - `src/app/api/v1/teams/[teamId]/members/[memberId]/role/route.ts`
  - `src/app/api/v1/invites/accept/route.ts`
  - `src/app/api/v1/uploads/logo-signature/route.ts`
- **Goal:** Wire Better Auth handler and all `FEAT-01` REST endpoints with session guards, `coach` RBAC checks, Zod validation, and uniform error responses.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-05` [Client State]: Auth Client, Typed API Fetcher & Team/Roster Query Hooks
- **Spec Ref:** [`docs/api/teams.md`](../api/teams.md)
- **Declared Target Files:**
  - `src/lib/auth-client.ts`
  - `src/lib/api-client.ts`
  - `src/hooks/use-teams.ts`
- **Goal:** Create the Better Auth React client, typed fetch wrapper, TanStack Query provider/hooks for listing teams, creating teams/players, generating invites, and updating member roles.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-06` [UI Views]: Auth Pages, Team Switcher, Roster/Role Manager & Join Flow
- **Spec Ref:** [`docs/PRD.md`](../PRD.md) *(FEAT-01)*, [`docs/api/teams.md`](../api/teams.md)
- **Declared Target Files:**
  - `src/app/(auth)/login/page.tsx`
  - `src/app/(auth)/signup/page.tsx`
  - `src/app/(auth)/forgot-password/page.tsx`
  - `src/app/(dashboard)/teams/page.tsx`
  - `src/app/(dashboard)/teams/[teamId]/roster/page.tsx`
  - `src/app/join/page.tsx`
  - `src/components/teams/team-form.tsx`
  - `src/components/teams/roster-manager.tsx`
- **Goal:** Build mobile-first auth pages, team creation/switcher (with Cloudinary logo upload), roster & role management UI, and `/join` invite/claim flow with loading, empty, and inline error states.
- **Verification Command:** `pnpm typecheck && pnpm lint && pnpm build`
- **Status:** `COMPLETED`

### `TASK-07` [Verification]: Dedicated Unit Tests (Roles, Claim Links) & Build Check
- **Spec Ref:** [`docs/PRD.md`](../PRD.md) *(FEAT-01 Acceptance Criteria)*
- **Declared Target Files:**
  - `tests/teams-and-invites.test.ts`
- **Goal:** Verify single-use claim token redemption, 7-day expiry checks, last-coach demotion guard (`409`), and role-check helpers in a dedicated Vitest suite plus full production build.
- **Verification Command:** `pnpm test && pnpm build`
- **Status:** `COMPLETED`

---

## 5. Where We Ended & Continuity Notes
*(Filled by `implement` once all tasks are complete)*

- **Final Status:** `Completed` (`2026-12-22`)
- **Files Modified / Created:**
  - `src/db/schema/auth.ts`, `src/db/schema/teams.ts`, `src/db/schema/index.ts`, `src/db/migrations/0000_quick_avengers.sql`
  - `src/lib/http/envelope.ts`, `src/lib/validators/teams.ts`
  - `src/lib/auth.ts`, `src/lib/services/team.service.ts`, `src/lib/services/invite.service.ts`
  - `src/app/api/auth/[...all]/route.ts`, `src/app/api/v1/teams/**`, `src/app/api/v1/invites/accept/route.ts`, `src/app/api/v1/uploads/logo-signature/route.ts`
  - `src/lib/auth-client.ts`, `src/lib/api-client.ts`, `src/hooks/use-teams.ts`
  - `src/app/(auth)/**`, `src/app/(dashboard)/teams/**`, `src/app/join/page.tsx`, `src/components/teams/**`
  - `tests/teams-and-invites.test.ts`, `vitest.config.ts`
- **Known Limitations / Deferred to Future Slices:**
  - Google OAuth deferred to fast-follow; Match creation belongs to Slice `002` (`FEAT-02`).
- **Recommended Next Slice:** `002-match-setup-configuration.md` (`FEAT-02`)
