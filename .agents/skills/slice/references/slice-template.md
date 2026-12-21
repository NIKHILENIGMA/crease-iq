# Vertical Slice & Master Barrel Templates (`docs/tasks/`)

Use these templates when creating or updating the master barrel index (`docs/tasks/README.md`) and generating a thin, human-readable vertical slice plan (`docs/tasks/00X-<slug>.md`).

---

## 1. Master Barrel Index Template (`docs/tasks/README.md`)

```markdown
# Project Master Task & Slice Index (`docs/tasks/`)

> **Master Execution Index:**
> - This `README.md` tracks all product features from `docs/PRD.md`.
> - Each feature has a thin, human-readable vertical slice plan (`001-<slug>.md`, `002-<slug>.md`, ...) linking to deep-dive specs in `docs/SCHEMA_MODEL.md`, `docs/api/`, and `docs/UI_SPEC/`.
> - **Cohesive Task Execution:** When implementing, `implement` opens the active `00X-<slug>.md` plus only the spec file(s) referenced by the active `TASK-XX`, executing one cohesive task at a time.
> - **Slice Statuses:** `Not Sliced` ➔ `Planned` ➔ `In Progress` ➔ `Completed`. `slice` sets `Not Sliced` / `Planned`; `implement` sets `In Progress` / `Completed`. **Only one slice may be `In Progress` at a time.**

## Master Execution Index

| Slice # | Slice File | Feature ID | Phase | Priority | Status | Started | Completed | Summary |
|---|---|---|---|---|---|---|---|---|
| `001` | [001-<feat-slug>.md](./001-<feat-slug>.md) | `FEAT-01` | Phase 1: MVP Core | **P0** | `Completed` | YYYY-MM-DD | YYYY-MM-DD | <End-to-end slice summary> |
| `002` | [002-<next-feat-slug>.md](./002-<next-feat-slug>.md) | `FEAT-02` | Phase 1: MVP Core | **P0** | `In Progress` | YYYY-MM-DD | — | <End-to-end slice summary> |
| `003` | [003-<next-feat-slug>.md](./003-<next-feat-slug>.md) | `FEAT-03` | Phase 1: MVP Core | **P0** | `Planned` | — | — | <End-to-end slice summary> |
| — | — | `FEAT-04` | Phase 1: MVP Core | **P0** | `Not Sliced` | — | — | <Feature summary from PRD> |
```

---

## 2. Individual Vertical Slice Template (`docs/tasks/00X-<slug>.md`)

> **Rule:** Keep this file thin (~80–140 lines) and human-readable. Do **not** duplicate full schema tables, JSON payloads, or UI state tables—link to `docs/SCHEMA_MODEL.md`, `docs/api/<domain>.md`, and `docs/UI_SPEC/00X-<slug>.md`.

````markdown
# Slice `00X`: <Feature Name> (`<FEAT-ID>`)

- **Feature ID:** `<FEAT-ID>`
- **Phase / Priority:** `<Phase 1: MVP Core / P0>`
- **Status:** `Planned` *(`implement` sets `In Progress` when TASK-01 starts and `Completed` when all tasks are `COMPLETED`)*
- **Derived From:** [`docs/PRD.md`](../PRD.md), [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md)
- **Started:** `—`
- **Completed:** `—`

---

## 1. What We Are Building (Human Overview)
<2–4 plain-English sentences explaining what the user can do end-to-end once this slice ships.>

### User Flow
1. <Step 1: e.g., User opens `/login` and signs in via magic link>
2. <Step 2: e.g., First-time users are redirected to `/onboarding` to save their profile>
3. <Step 3: e.g., User creates a resource and sees it listed on `/dashboard`>

---

## 2. Deep-Dive Spec References
*(Read only the spec needed for the active task—do not duplicate their contents here.)*

- **Data Model & Schema:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md) *(Tables: `<table_1>`, `<table_2>`)*
- **API Contracts:** [`docs/api/<domain>.md`](../api/<domain>.md) *(Endpoints: `<METHOD /path>`, ...)*
- **UI & Brand Specs:** [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md), [`docs/UI_SPEC/00X-<slug>.md`](../UI_SPEC/00X-<slug>.md)

---

## 3. Key Business Rules & Scope Boundary
- **Permissions / RBAC:** <Who can access what; cross-tenant behavior>
- **Rule 1:** <Plain-English domain rule, e.g., totals are always calculated server-side in integer paise/cents>
- **Rule 2:** <Edge case / conflict behavior, e.g., duplicate phone returns 409>
- **Out of Scope (Next Slice):** <Explicitly state what belongs to the next slice>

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
| `TASK-01` | Data Layer | Database Schema & Migration | `TO_DO` |
| `TASK-02` | Contracts | Validation Schemas & DTOs | `TO_DO` |
| `TASK-03` | Services | Domain Business Logic & Auth Guards | `TO_DO` |
| `TASK-04` | API Routes | HTTP Endpoints & Error Mapping | `TO_DO` |
| `TASK-05` | Client State | Typed Fetcher & Query/Mutation Hooks | `TO_DO` |
| `TASK-06` | UI Views | Pages, Forms & Loading/Empty/Error States | `TO_DO` |
| `TASK-07` | Verification | Dedicated Unit/Smoke Tests & Build Check | `TO_DO` |

---

### `TASK-01` [Data Layer]: Database Schema & Migration
- **Spec Ref:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md)
- **Declared Target Files:**
  - `src/server/db/schema/*.ts`
  - `drizzle/*`
- **Goal:** Define the new tables, enums, indexes, and foreign keys, then generate and apply the database migration.
- **Verification Command:** `pnpm db:migrate && pnpm typecheck`
- **Status:** `TO_DO`

### `TASK-02` [Contracts]: Validation Schemas & DTOs
- **Spec Ref:** [`docs/api/<domain>.md`](../api/<domain>.md)
- **Declared Target Files:**
  - `src/contracts/<domain>.ts`
- **Goal:** Define request/response Zod schemas and inferred TypeScript DTOs for all endpoints in this slice.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `TO_DO`

### `TASK-03` [Services]: Domain Business Logic & Auth Guards
- **Spec Ref:** [`docs/SCHEMA_MODEL.md`](../SCHEMA_MODEL.md), [`docs/api/<domain>.md`](../api/<domain>.md)
- **Declared Target Files:**
  - `src/server/auth.ts`
  - `src/server/services/<domain>.service.ts`
- **Goal:** Implement authentication/ownership guards and transactional service methods for creating, reading, and updating records.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `TO_DO`

### `TASK-04` [API Routes]: HTTP Endpoints & Error Mapping
- **Spec Ref:** [`docs/api/<domain>.md`](../api/<domain>.md)
- **Declared Target Files:**
  - `src/server/http/errors.ts`
  - `src/app/api/v1/<route>/route.ts`
- **Goal:** Wire HTTP route handlers with Zod validation, service calls, and uniform `{ data }` / `{ error }` JSON responses.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `TO_DO`

### `TASK-05` [Client State]: Typed Fetcher & Query/Mutation Hooks
- **Spec Ref:** [`docs/api/<domain>.md`](../api/<domain>.md)
- **Declared Target Files:**
  - `src/lib/api-client.ts`
  - `src/hooks/use-<domain>.ts`
- **Goal:** Build the typed API client and React Query hooks with cache invalidation for this feature's endpoints.
- **Verification Command:** `pnpm typecheck && pnpm lint`
- **Status:** `TO_DO`

### `TASK-06` [UI Views]: Pages, Forms & Loading/Empty/Error States
- **Spec Ref:** [`docs/BRAND_DESIGN.md`](../BRAND_DESIGN.md), [`docs/UI_SPEC/00X-<slug>.md`](../UI_SPEC/00X-<slug>.md)
- **Declared Target Files:**
  - `src/app/(protected)/<route>/page.tsx`
  - `src/components/<domain>/*.tsx`
- **Goal:** Implement the user-facing pages and forms with loading skeletons, empty states, and inline/banner error handling.
- **Verification Command:** `pnpm typecheck && pnpm lint && pnpm build`
- **Status:** `TO_DO`

### `TASK-07` [Verification]: Dedicated Unit/Smoke Tests & Build Check
- **Spec Ref:** [`docs/PRD.md`](../PRD.md) *(Acceptance Criteria)*
- **Declared Target Files:**
  - `tests/<domain>.test.ts`
- **Goal:** Verify core business rules, edge cases, and build health in a dedicated testing pass without mixing tests into implementation tasks.
- **Verification Command:** `pnpm test && pnpm build`
- **Status:** `TO_DO`

---

## 5. Where We Ended & Continuity Notes
*(Filled by `implement` once all tasks are complete)*

- **Final Status:** `Completed` *(with completion date)*
- **Files Modified / Created:**
  - `<file_1>`
- **Known Limitations / Deferred to Future Slices:**
  - `<None or details for next slice>`
- **Recommended Next Slice:** `[00X+1-<next-feature>.md](./00X+1-<next-feature>.md)`
````
