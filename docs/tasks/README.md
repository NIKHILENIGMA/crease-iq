# Project Master Task & Slice Index (`docs/tasks/`)

> **Master Execution Index:**
> - This `README.md` tracks all product features from `docs/PRD.md`.
> - Each feature has a thin, human-readable vertical slice plan (`001-<slug>.md`, `002-<slug>.md`, ...) linking to deep-dive specs in `docs/SCHEMA_MODEL.md` and `docs/api/`.
> - **Cohesive Task Execution:** When implementing, `implement` opens the active `00X-<slug>.md` plus only the spec file(s) referenced by the active `TASK-XX`, executing one cohesive task at a time.
> - **Slice Statuses:** `Not Sliced` ➔ `Planned` ➔ `In Progress` ➔ `Completed`. `slice` sets `Not Sliced` / `Planned`; `implement` sets `In Progress` / `Completed`. **Only one slice may be `In Progress` at a time.**

## Master Execution Index

| Slice # | Slice File | Feature ID | Phase | Priority | Status | Started | Completed | Summary |
|---|---|---|---|---|---|---|---|---|
| `001` | [001-team-onboarding-roles.md](./001-team-onboarding-roles.md) | `FEAT-01` | Phase 1: MVP Core | **P0** | `Completed` | 2026-12-22 | 2026-12-22 | Multi-team creation, Cloudinary logo upload, invite/claim onboarding, and independent `coach`/`scorer`/`player` roles |
| `002` | [002-match-setup-configuration.md](./002-match-setup-configuration.md) | `FEAT-02` | Phase 1: MVP Core | **P0** | `Completed` | 2026-12-22 | 2026-12-22 | Match setup, flexible overs, custom phases, playing squad, and external/intra-squad modes |
| `003` | [003-live-ball-scorer.md](./003-live-ball-scorer.md) | `FEAT-03` | Phase 1: MVP Core | **P0** | `Completed` | 2026-12-22 | 2026-12-22 | Mobile-first live ball-by-ball scorer with IndexedDB offline caching & idempotent sync |
| `004` | [004-live-scoreboard-scorecard.md](./004-live-scoreboard-scorecard.md) | `FEAT-04` | Phase 1: MVP Core | **P0** | `Completed` | 2026-12-22 | 2026-12-22 | Live match scoreboard with 4s smart polling and server-side privacy-enforced scorecard |
| `005` | [005-cricket-analytics-dashboard.md](./005-cricket-analytics-dashboard.md) | `FEAT-05` | Phase 1: MVP Core | **P0** | `Completed` | 2026-12-23 | 2026-12-23 | Role-restricted batting, bowling, fielding, phase-wise, worm, and last-N-match analytics |
| `006` | [006-user-settings-profile.md](./006-user-settings-profile.md) | `FEAT-06` | Phase 1.5: Pre-Launch | **P0** | `Completed` | 2026-12-29 | 2026-12-29 | Sectioned `/settings` page: General, Global Cricket Role, Email Notifications & Change Password |
| `007` | [007-roster-kick-match-soft-delete.md](./007-roster-kick-match-soft-delete.md) | `FEAT-07` | Phase 1.5: Pre-Launch | **P0** | `Completed` | 2026-12-30 | 2026-12-30 | Coach-only roster kick (preserving history & allowing rejoin) and match soft-delete (`deletedAt`) |
| `008` | [008-team-events-board.md](./008-team-events-board.md) | `FEAT-08` | Phase 1.5: Pre-Launch | **P0** | `Completed` | 2026-12-30 | 2026-12-30 | Dedicated `/teams/[teamId]/events` schedule board (Coach CRUD, Player read-only) |
| `009` | [009-coach-email-messaging.md](./009-coach-email-messaging.md) | `FEAT-09` | Phase 1.5: Pre-Launch | **P0** | `Completed` | 2026-12-30 | 2026-12-31 | Coach-to-player one-way Resend email composer, recipient picker & `team_email_logs` history |
