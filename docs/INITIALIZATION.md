# Workspace Initialization Plan (`docs/INITIALIZATION.md`)

- **Architecture Source:** [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md)
- **Status:** 🟢 COMPLETED
- **Initialized At:** 2026-12-21T23:45:00+05:30

---

## 1. Locked Decisions Matrix

| Surface / Tooling | Decision | Exact Flags / Configuration |
|---|---|---|
| **Package Manager** | `pnpm` | Single Next.js full-stack app (`package.json`, `pnpm-lock.yaml`) |
| **App Shell (Root)** | Next.js (App Router, TS, `src/`) | `pnpm dlx create-next-app@latest . --ts --tailwind --biome --app --src-dir --import-alias "@/*" --use-pnpm --yes --skip-install --disable-git` |
| **UI & Styling** | Tailwind CSS + shadcn/ui | `pnpm dlx shadcn@latest init --defaults --yes` |
| **Database & Auth Wiring** | Drizzle ORM + Neon + Better Auth | Base `src/db/index.ts`, `drizzle.config.ts`, `src/lib/auth.ts`, and `/api/health` stub (no feature tables) |
| **Linter & Formatter** | Biome | Preset from `templates/linters/biome.json` (`./biome.json`) |
| **Git Guardrails** | Commitlint + Husky v9 + lint-staged | `[TASK-XX]` subject format accepted (`commitlint.config.mjs`, `.lintstagedrc.json`, `.husky/`) |
| **Local Services & Env** | NeonDB (`.env.example`) + Optional Docker Postgres | `postgres:16-alpine` on port `5432` in `docker-compose.yml` for local offline dev/CI |
| **CI/CD Pipeline** | GitHub Actions | `.github/workflows/ci.yml` (`typecheck`, `lint`, `build`) |

---

## 2. Foundation Step-by-Step Execution Board

- [x] **STEP-01: Git Init & Next.js App Shell (Root)**
  - *Action:* Initialize git if needed and run non-interactive `create-next-app` at root with `--ts --tailwind --biome --app --src-dir --skip-install --disable-git`.
  - *Status:* `[DONE]`

- [x] **STEP-02: UI Primitives (`shadcn/ui`) & PWA Manifest Stub**
  - *Action:* Run `pnpm dlx shadcn@latest init --defaults --yes` and add minimal `public/manifest.webmanifest` stub.
  - *Status:* `[DONE]`

- [x] **STEP-03: Base Dependencies & Health/DB/Auth Wiring**
  - *Action:* Install core runtime/dev packages (`drizzle-orm`, `@neondatabase/serverless`, `better-auth`, `zod`, `vitest`, `drizzle-kit`), add base `src/db/index.ts`, `drizzle.config.ts`, and `src/app/api/health/route.ts`.
  - *Status:* `[DONE]`

- [x] **STEP-04: Quality, Tooling & Git Guardrails**
  - *Action:* Copy presets from `templates/` (`biome.json`, `.editorconfig`, `commitlint.config.mjs`, `.lintstagedrc.json`, `.husky/`), add `typecheck`/`lint`/`test` scripts, and configure `core.hooksPath`.
  - *Status:* `[DONE]`

- [x] **STEP-05: Local Backing Services & Environment Stubs**
  - *Action:* Generate `docker-compose.yml` (optional local Postgres 16 on port 5432) and `.env.example` (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `CLOUDINARY_*`).
  - *Status:* `[DONE]`

- [x] **STEP-06: CI/CD Pipeline & Agent Engineering Rules**
  - *Action:* Copy `.github/workflows/ci.yml`, create root `AGENTS.md`, and write `docs/rules/` (`code-standards.md`, `testing-integrity.md`).
  - *Status:* `[DONE]`

- [x] **STEP-07: Dependency Install, Format Normalization & Verification**
  - *Action:* Run `pnpm install`, normalize formatting (`npx @biomejs/biome check --write .`), and verify `pnpm typecheck`, `pnpm lint`, and `pnpm build` exit `code: 0`.
  - *Status:* `[DONE]`
