# Slice `006`: User Settings & Global Cricket Profile (`FEAT-06`)

- **Feature ID:** `FEAT-06`
- **Phase / Priority:** `Phase 1.5: Pre-Launch Polish / P0`
- **Status:** `Completed`
- **Started:** `2026-12-29`
- **Completed:** `2026-12-29`
- **Derived From:** [`docs/PRD.md`](../PRD.md), [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md)

---

## 1. What We Are Building (Human Overview)
Authenticated users can open a dedicated, sectioned `/settings` page from the sidebar user card to manage:
1. **General:** Display name & profile picture (uploaded to Cloudinary via `/api/v1/uploads/logo-signature`).
2. **Cricket Profile:** Global playing role (`batsman`, `bowler`, `all_rounder`, `wicketkeeper`) + batting/bowling styles, synced across all teams and used in Roster badges & Live Scorer bowler filters.
3. **Notifications:** Email notifications opt-in/out toggle (default `ON`).
4. **Security:** Change password via Better Auth.

---

## 2. Deep-Dive Spec References
- **Data Model & Schema:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md) (`playing_role` enum, `users`, `player_profiles`)
- **API Contracts:** [`docs/api/settings.md`](../api/settings.md), [`docs/api/teams.md`](../api/teams.md)

---

## 3. Cohesive Execution Plan (Layer by Layer)

| Task | Layer | Title | Status |
|---|---|---|---|
| `TASK-01` | Schema & Migration | Add `playingRole`, Styles & `emailNotificationsEnabled` to `auth.ts` and `teams.ts` + Migration | `COMPLETED` |
| `TASK-02` | Contracts & Upload | Settings Zod Schemas & Allow Authenticated Avatar Upload Signature | `COMPLETED` |
| `TASK-03` | Service & API | `settings.service.ts` + `GET`/`PATCH /api/v1/settings/profile` | `COMPLETED` |
| `TASK-04` | Client State | `api-client.ts` Helpers & `use-settings.ts` React Query Hooks | `COMPLETED` |
| `TASK-05` | UI Views | Sectioned `/settings` Page & Sidebar Link + Roster/Scorer Role Integration | `COMPLETED` |
| `TASK-06` | Verification | Unit Tests (`tests/settings-profile.test.ts`), `typecheck`, `lint`, `build` | `COMPLETED` |

---

### `TASK-01` [Schema & Migration]: Add `playingRole`, Styles & `emailNotificationsEnabled` + Migration
- **Spec Ref:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md)
- **Declared Target Files:**
  - `src/db/schema/auth.ts`
  - `src/db/schema/teams.ts`
  - `src/lib/auth.ts` *(if `additionalFields` needed for Better Auth user)*
- **Goal:** Add `playing_role` enum, `playingRole`, `battingStyle`, `bowlingStyle`, `emailNotificationsEnabled` (`default: true`) on `user`, and `playingRole` on `player_profiles`, then generate & run Drizzle migration.
- **Verification Command:** `pnpm db:generate -- --name=add_user_settings_and_role && pnpm typecheck`
- **Status:** `COMPLETED`

### `TASK-02` [Contracts & Upload]: Settings Zod Schemas & Avatar Upload Signature
- **Spec Ref:** [`docs/api/settings.md`](../api/settings.md), [`docs/api/teams.md`](../api/teams.md)
- **Declared Target Files:**
  - `src/lib/validators/settings.ts`
  - `src/app/api/v1/uploads/logo-signature/route.ts`
- **Goal:** Define `updateProfileSettingsSchema` & `profileSettingsResponseSchema`; allow any authenticated user to request a Cloudinary upload signature for `folder: 'creaseiq/avatars'` (while keeping team logo uploads `coach`-scoped if `teamId` is passed).
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-03` [Service & API]: Settings Service & `/api/v1/settings/profile` Route
- **Spec Ref:** [`docs/api/settings.md`](../api/settings.md)
- **Declared Target Files:**
  - `src/lib/services/settings.service.ts`
  - `src/app/api/v1/settings/profile/route.ts`
- **Goal:** Implement `getUserProfileSettings` and transactional `updateUserProfileSettings` (syncing `name`, `playingRole`, `battingStyle`, `bowlingStyle` to `player_profiles`), plus `GET`/`PATCH` route handlers.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-04` [Client State]: Typed Settings Fetchers & React Query Hooks
- **Spec Ref:** [`docs/api/settings.md`](../api/settings.md)
- **Declared Target Files:**
  - `src/lib/api-client.ts`
  - `src/hooks/use-settings.ts`
- **Goal:** Add `fetchProfileSettings` / `updateProfileSettings` in `api-client.ts` and `useProfileSettings` / `useUpdateProfileSettings` hooks.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `COMPLETED`

### `TASK-05` [UI Views]: Sectioned `/settings` Page, Sidebar Link & Role Integration
- **Spec Ref:** [`docs/api/settings.md`](../api/settings.md), [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md)
- **Declared Target Files:**
  - `src/app/(dashboard)/settings/page.tsx`
  - `src/components/settings/settings-shell.tsx`
  - `src/components/layout/app-shell.tsx`
- **Goal:** Build sectioned `/settings` (`General`, `Cricket Profile`, `Notifications`, `Security` with `authClient.changePassword`) and link from the sidebar user card.
- **Verification Command:** `pnpm typecheck && pnpm lint && pnpm build`
- **Status:** `COMPLETED`

### `TASK-06` [Verification]: Settings Unit Tests & Full Suite Check
- **Spec Ref:** [`docs/rules/testing-integrity.md`](../rules/testing-integrity.md)
- **Declared Target Files:**
  - `tests/settings-profile.test.ts`
- **Goal:** Verify profile validation, global role sync to `player_profiles`, and default `emailNotificationsEnabled = true`.
- **Verification Command:** `pnpm typecheck && pnpm lint && pnpm test && pnpm build`
- **Status:** `COMPLETED`

---

## 6. Where We Ended & Continuity Notes
- **Implemented:** `playing_role` enum, `user` profile/notification columns, migration `0004_add_user_settings_and_role.sql`, avatar upload signature (`creaseiq/avatars`), `GET`/`PATCH /api/v1/settings/profile`, `useProfileSettings` / `useUpdateProfileSettings`, sectioned `/settings` UI (General, Cricket Profile, Notifications, Security), sidebar link, and 7 unit tests in `tests/settings-profile.test.ts`.
- **Pending Environment Action:** Run `pnpm db:migrate` against your target Postgres database to apply `0004_add_user_settings_and_role.sql`.
- **Next Slice:** `007` (`FEAT-07` — Coach Roster Removal & Match Soft-Delete).
