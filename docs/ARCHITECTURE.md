# System Architecture: Cricket Performance Tracker & Live Scorer

## 1. Architecture Overview & 7-Layer Stack Matrix
- **Derived from PRD:** [`docs/PRD.md`](./PRD.md)
- **Target Scale Stage:** Case 1: 1–10k Users (Day 1 Baseline Production)
- **Architecture Pattern:** Single Next.js Full-Stack Modular Monolith (`src/app`, `src/db`, `src/lib`)
- **Deep-Dive Specifications:**
  - **Data Model & Schemas:** [`docs/SCHEMA_MODEL.md`](./SCHEMA_MODEL.md)
  - **API Contracts:** [`docs/api/README.md`](./api/README.md)

### 1.1 Technology Stack Matrix (7 Layers)
| Layer | Decision / Technology | Rationale & Trade-Off |
|---|---|---|
| **1. Language & Runtime** | TypeScript 5 / Node.js 22 LTS | End-to-end type safety from Drizzle DB schema to React UI; fast serverless execution on Vercel. |
| **2. Backend Framework** | Next.js App Router Route Handlers (`/api/*`) + Domain Services | Zero separate API server to deploy or maintain; co-located with frontend routes and Better Auth. |
| **3. Frontend Framework** | Next.js (React) Mobile-First Web App + PWA Manifest | Installable on scorers' phones at the ground; responsive desktop views for Coach analytics. |
| **4. Data Layer & Validation** | NeonDB (Serverless Postgres) + Drizzle ORM + Zod | Lightweight serverless SQL with zero code-gen overhead; Zod validates all API inputs and offline payloads. |
| **5. Tooling & Compilers** | `pnpm` + Biome + Tailwind CSS | Fast hard-linked installs, sub-second linting/formatting, and deterministic utility-first styling. |
| **6. Frontend State & UI** | TanStack Query + Zustand + `IndexedDB` + shadcn/ui + Recharts | TanStack Query handles live scoreboard polling; `IndexedDB` persists offline deliveries; shadcn/ui + Recharts power mobile UI and analytics. |
| **7. Testing & Quality DX** | Vitest + Playwright + Husky + Commitlint | Unit tests for cricket scoring/stat math; Playwright E2E for privacy and offline sync; Conventional Commits enforced. |

---

## 2. High-Level System Architecture Diagram

```mermaid
flowchart TD
  subgraph Clients["Client Layer (Mobile-First Web / PWA)"]
    Coach["Coach (Admin)\nMobile & Desktop Web"]
    Scorer["Scorer\nMobile PWA + IndexedDB Queue"]
    Player["Player\nMobile Web (Live & Own Stats)"]
  end

  subgraph Edge["Edge, CDN & Media"]
    VercelEdge["Vercel Edge Network\n(SSL/TLS, Routing, Static Assets)"]
    Cloudinary["Cloudinary\n(Direct Team Logo Uploads & CDN)"]
  end

  subgraph App["Next.js Full-Stack Application (Vercel)"]
    Auth["Better Auth\n(Sessions, Orgs, Roles, Invite/Claim)"]
    API["REST API Route Handlers\n(/api/v1/* + Privacy Projections)"]
    Domain["Domain Services\n(Scoring Engine, Stats Aggregator)"]
  end

  subgraph Data["Persistence & Transactional Services"]
    NeonPool["Neon Pooled Connection\n(PgBouncer Transaction Pooling)"]
    NeonDB[("NeonDB Serverless Postgres\n(Auth, Teams, Matches, Deliveries)")]
    Resend["Resend\n(Password Resets & Email Invites)"]
  end

  Coach --> VercelEdge
  Scorer --> VercelEdge
  Player --> VercelEdge
  Coach -. Direct Signed Upload .-> Cloudinary

  VercelEdge --> Auth
  VercelEdge --> API
  Auth --> NeonPool
  API --> Domain --> NeonPool
  Auth -. Transactional Emails .-> Resend
  NeonPool --> NeonDB
```

---

## 3. Repository Topology & Folder Structure

```text
.
├── public/
│   ├── manifest.webmanifest    # PWA manifest for mobile home-screen install
│   └── icons/                  # App icons for iOS/Android home screens
├── src/
│   ├── app/
│   │   ├── (auth)/             # Login, signup, claim-profile, and invite routes
│   │   ├── (dashboard)/        # Team switcher, roster, matches, live scorer, analytics
│   │   └── api/
│   │       ├── auth/[...all]/  # Better Auth catch-all handler
│   │       └── v1/             # Versioned REST endpoints (teams, matches, scoring, analytics)
│   ├── components/
│   │   ├── ui/                 # shadcn/ui primitives & Recharts wrappers
│   │   ├── scorer/             # One-tap ball scorer, wicket modal, offline sync indicator
│   │   └── analytics/          # Batting, bowling, fielding, phase & worm charts
│   ├── db/
│   │   ├── index.ts            # Neon HTTP/Pool Drizzle client
│   │   ├── schema/             # Drizzle tables (auth, teams, players, matches, deliveries)
│   │   └── migrations/         # Drizzle Kit SQL migrations
│   └── lib/
│       ├── auth.ts             # Better Auth config (Drizzle adapter + Organizations plugin)
│       ├── offline/            # IndexedDB delivery queue & idempotent sync worker
│       ├── services/           # Cricket scoring rules, stat calculator, privacy projections
│       └── validators/         # Shared Zod schemas for requests & offline payloads
├── docs/
│   ├── CONTEXT.md              # Brainstormed product & stack context
│   ├── PRD.md                  # Product requirements document
│   ├── ARCHITECTURE.md         # System overview & index (this file)
│   ├── SCHEMA_MODEL.md         # Deep-dive DB schemas & ER diagram
│   └── api/                    # API contracts index & domain specs
└── package.json
```

---

## 4. Cross-Cutting Concerns & Security
- **Authentication & Multi-Team RBAC:** Better Auth manages `HttpOnly`, `Secure`, `SameSite=Lax` session cookies and the `organization` plugin for multi-team memberships (`coach`, `scorer`, `player`). Independent `scorer` permissions are checked per request against the team membership record.
- **Server-Side Privacy Projection:** Scorecard and analytics endpoints strictly inspect the caller's role in the target team. When `role === 'player'`, the API strips all teammates' individual stat lines and returns only team totals plus rows matching the caller's `player_profile_id`.
- **Offline Idempotency & Data Integrity:** Each scored delivery carries a client-generated UUID/sequence key (`client_event_id`) and `(innings_id, sequence_number)`. Server ingestion runs inside a Postgres transaction with `ON CONFLICT DO NOTHING` on `client_event_id`, preventing duplicate balls during flaky ground reconnects.
- **Last-Delivery Edits & Match Closure:** Only `coach` can transition a match to `ABANDONED` or `COMPLETED` early, or mutate the last delivery after play.
- **Secrets Management:** Environment variables (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, `CLOUDINARY_*`) stored in Vercel Project Environment Variables (never committed to git).

---

## 5. Operational Infrastructure & Scaling Stage
*(Aligned with Scale Tier: Case 1 — 1 to 10,000 Users)*

| Component | Target Architecture | Operational Strategy |
|---|---|---|
| **Hosting & Compute** | Vercel (Next.js Serverless Functions + Edge CDN) | Automatic preview deployments on PRs and zero-downtime production deploys from `main` via GitHub integration. |
| **Edge & SSL** | Vercel Edge Network | Automatic HTTPS/TLS, Brotli compression, and edge caching for static/PWA assets. |
| **Object Storage & CDN** | Cloudinary | Signed direct browser uploads for optional team logos; URLs stored in Postgres, bypassing Next.js server memory. |
| **DB Connection Pooling** | Neon Pooled Connection (PgBouncer) | Transaction-level pooling (`-pooler` endpoint) prevents serverless lambda connection exhaustion. |
| **Async / Live Updates** | TanStack Query Smart Polling (3–5s on `LIVE` matches) | Zero extra WebSocket/broker infrastructure for MVP 1; polling pauses automatically when match status is `COMPLETED` or tab is hidden. |
| **Transactional Email** | Resend | Handles password resets and email-based team/claim invites with configured SPF/DKIM records. |
| **Observability & Alerts** | Sentry + Better Stack / Uptime Kuma | Real-time client/server error tracking (including offline sync failures) and 60s `/api/health` uptime pings. |
| **Database Backups & PITR** | Neon Built-in Branching & History (PITR) | Continuous WAL history retention in Neon allowing point-in-time recovery before accidental data loss. |
