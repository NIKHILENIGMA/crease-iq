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
| — | — | `FEAT-06` | Phase 2: Fast-Follow | **P1** | `Not Sliced` | — | — | Post-match private coaching notes and player feedback |
| — | — | `FEAT-07` | Phase 3: Backlog | **P2** | `Not Sliced` | — | — | Exportable PDF/CSV match reports and season summaries |
