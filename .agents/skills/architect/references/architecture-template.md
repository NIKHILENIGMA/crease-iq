# System Architecture Reference Templates

Use these templates to generate or update the modular architecture specs:
1. `docs/ARCHITECTURE.md` — Lean system overview & index (~150–250 lines)
2. `docs/SCHEMA_MODEL.md` — Deep-dive database schemas, ER diagram, constraints & indexes
3. `docs/api/README.md` — API endpoint index & shared envelope conventions

> **Output Constraints:**
> - **Overview vs. Deep-Dive Split:** Keep `docs/ARCHITECTURE.md` focused on system topology, 7-layer stack, repo structure, security, and operational infrastructure. Put full DB tables in `docs/SCHEMA_MODEL.md` and API contracts in `docs/api/`.
> - **7-Layer Stack Coverage:** Explicitly document the stack across the 7 layers (Languages, Backend, Frontend, Data/ORM/Validation, Tooling, State/UI, and Testing/Guardrails).
> - **Operational Infrastructure & Scale Tier:** Document hosting, reverse proxy, S3 presigned direct uploads, connection pooling (PgBouncer), message queues (BullMQ/Kafka), and backups based on the scale tier (Case 1: 1–10k users vs. Case 2: 10k–100k users).

---

## 1. `docs/ARCHITECTURE.md` Template (Overview & Index)

````markdown
# System Architecture: <Product Name>

## 1. Architecture Overview & 7-Layer Stack Matrix
- **Derived from PRD:** [`docs/PRD.md`](./PRD.md)
- **Target Scale Stage:** <e.g., Case 1: 1–10k Users (Baseline Production) | Case 2: 10k–100k Users (Hardened HA)>
- **Architecture Pattern:** <e.g., Turborepo Monorepo (Apps + Packages) / Modular Monolith / Client-API Split>
- **Deep-Dive Specifications:**
  - **Data Model & Schemas:** [`docs/SCHEMA_MODEL.md`](./SCHEMA_MODEL.md)
  - **API Contracts:** [`docs/api/README.md`](./api/README.md)
  - **UI Specifications:** [`docs/BRAND_DESIGN.md`](./BRAND_DESIGN.md) & [`docs/UI_SPEC/`](./UI_SPEC/)

### 1.1 Technology Stack Matrix (7 Layers)
| Layer | Decision / Technology | Rationale & Trade-Off |
|---|---|---|
| **1. Language & Runtime** | <e.g., TypeScript / Node.js 22 LTS or Go 1.23 or Python 3.12> | <e.g., End-to-end type safety across web, mobile, and API> |
| **2. Backend Framework** | <e.g., NestJS (Enterprise Modular) or Fastify/Hono or Go Fiber or FastAPI> | <e.g., Strict module encapsulation & dependency injection> |
| **3. Frontend Frameworks** | <Customer: Next.js (SSR/SEO) \| Admin: React + Vite (SPA) \| Mobile: Expo> | <Customer needs SEO/web sharing; Admin is pure authenticated SPA> |
| **4. Data Layer & Validation** | <PostgreSQL + Drizzle ORM + Zod / Valibot (or sqlc / Pydantic)> | <Zero runtime overhead, SQL-like query builder, type-safe schema inference> |
| **5. Tooling & Compilers** | <pnpm + Turborepo + Biome (Linter/Formatter) + Tailwind CSS> | <Sub-second linting, hard-link package caching, utility-first styling> |
| **6. Frontend State & UI** | <TanStack Query (Server State) + Zustand (UI State) + shadcn/ui> | <Clean separation of async cache from local UI drawers/modals> |
| **7. Testing & Quality DX** | <Vitest (Unit) + Playwright (E2E) + Testcontainers + Husky/Commitlint> | <Real disposable Postgres containers in CI; zero flaky DOM mocks> |

---

## 2. High-Level System Architecture Diagram

```mermaid
flowchart TD
  subgraph Clients["Client Layer (Surfaces)"]
    Web["Customer Web App\n(Next.js / SSR)"]
    Mobile["Customer & Field Mobile\n(Expo / React Native)"]
    Admin["Admin Backoffice\n(Vite + React / SPA)"]
  end

  subgraph Edge["Edge, CDN & Security"]
    Cloudflare["Cloudflare DNS & WAF\n(DDoS & Rate Limiting)"]
    ReverseProxy["Reverse Proxy\n(Nginx / Caddy SSL Termination)"]
    Storage["Object Storage & CDN\n(S3 / Cloudflare R2 Direct Uploads)"]
  end

  subgraph Backend["Application Services"]
    API["Core Backend API\n(HTTP REST / WebSocket)"]
    Worker["Background Queue Worker\n(BullMQ / Task Queue)"]
  end

  subgraph DataLayer["Persistence, Caching & Pooling"]
    Pooler["Connection Pooler\n(PgBouncer / Supavisor)"]
    PrimaryDB[("Primary Database\n(PostgreSQL - Writes)")]
    ReplicaDB[("Read Replica\n(PostgreSQL - Reads)")]
    Cache[("Redis Cache & Broker")]
  end

  Web --> Cloudflare --> ReverseProxy --> API
  Mobile --> Cloudflare --> ReverseProxy --> API
  Admin --> Cloudflare --> ReverseProxy --> API
  Web & Mobile -. Pre-Signed Direct Upload .-> Storage

  API --> Cache
  API -. Enqueue Jobs .-> Cache -. Consume .-> Worker
  API --> Pooler
  Worker --> Pooler
  Pooler --> PrimaryDB
  Pooler -. Read Queries .-> ReplicaDB
  PrimaryDB -. Streaming Replication .-> ReplicaDB
```

---

## 3. Repository Topology & Folder Structure

```text
.
├── apps/
│   ├── web/                    # Customer web application (Next.js SSR)
│   ├── mobile/                 # Mobile application (Expo / React Native)
│   ├── admin/                  # Backoffice dashboard (React + Vite SPA)
│   └── api/                    # Core backend service & background workers
├── packages/
│   ├── database/               # ORM schema, migrations, and seed scripts
│   ├── contracts/              # Shared runtime validation schemas & DTO types
│   ├── ui/                     # Shared design system components (shadcn/ui)
│   └── tsconfig/               # Shared TypeScript configurations
├── docs/
│   ├── PRD.md                  # Product requirements document
│   ├── ARCHITECTURE.md         # System overview & index (this file)
│   ├── SCHEMA_MODEL.md         # Deep-dive DB schemas & ER diagram
│   └── api/                    # Deep-dive REST API contracts
└── package.json
```

---

## 4. Cross-Cutting Concerns & Security
- **Authentication & RBAC:** Stateless JWT access tokens with rotating refresh tokens stored in HTTP-only cookies; role-based guards enforced at the gateway.
- **Data Integrity & Concurrency:** ACID transactions for multi-table updates; unique idempotency keys for payment/order requests.
- **Secrets Management:** Injected via Infisical / Doppler directly into CI/CD build environments and runtime containers.

---

## 5. Operational Infrastructure & Scaling Stage
*(Aligned with Scale Profile: Case 1 vs. Case 2)*

| Component | Target Architecture | Operational Strategy |
|---|---|---|
| **Hosting & Compute** | <e.g., Single VPS ($10–$20/mo Hetzner/DigitalOcean) running Docker Compose or PaaS (Railway/Render)> | Zero-downtime rolling deploys via GitHub Actions (`docker compose up -d --no-deps backend`). |
| **Edge & Reverse Proxy** | Nginx or Caddy | SSL/TLS termination (Let's Encrypt), Brotli compression, rate limiting, and port protection. |
| **Object Storage & CDN** | Cloudflare R2 / AWS S3 + CloudFront | Pre-signed upload URLs: clients upload photos/files directly to R2/S3, bypassing backend CPU/RAM. |
| **DB Connection Pooling** | PgBouncer / Supavisor | Transaction-level pooling maintaining 20 warm connections to prevent pool exhaustion. |
| **Async Queues & Workers** | Redis + BullMQ (or RabbitMQ) | Offloads transactional emails (Resend), image resizing, and push notifications from the HTTP loop. |
| **Observability & Alerts** | Sentry + Uptime Kuma | Real-time crash telemetry with stack traces; automated health pings every 60s alerting Telegram/Slack. |
| **Database Backups & PITR**| pgBackRest / WAL-G (or Managed Automated Backups) | Continuous WAL streaming to S3 for point-in-time recovery to the second before corrupt operations. |
````

---

## 2. `docs/SCHEMA_MODEL.md` Template (Data Deep-Dive)

````markdown
# Data Model & Schema Specifications: <Product Name>

- **Overview:** [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md)

## 1. Entity Relationship Diagram (`erDiagram`)
```mermaid
erDiagram
  USERS ||--o{ ORDERS : places
  ORDERS ||--|| PAYMENTS : settles
```

## 2. Database Table Specifications & Constraints

| Table Name | Columns & Types | Enums / Constraints | Indexes | Foreign Keys & Cascade Rules | Audit Columns |
|---|---|---|---|---|---|
| `users` | `id (uuid PK)`, `email (text)`, `role (enum)` | `role IN ('customer', 'staff', 'admin')` | `UNIQUE(email)`, `INDEX(role)` | None | `created_at`, `updated_at` |
| `orders` | `id (uuid PK)`, `customer_id (uuid)`, `total_cents (int)` | `status IN ('pending', 'processing', 'completed', 'cancelled')` | `INDEX(customer_id, created_at DESC)` | `customer_id -> users.id (RESTRICT)` | `created_at`, `updated_at` |
````

---

## 3. `docs/api/README.md` Template (API Index)

````markdown
# API Contracts Index: <Product Name>

- **Overview:** [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md)
- **Envelope Convention:** `{ "data": ... }` on success, `{ "error": { "code", "message", "details?" } }` on failure.

## Endpoint Registry by Domain

| Feature ID | Domain Spec | Method | Endpoint Path | Auth Required | Summary |
|---|---|---|---|---|---|
| `FEAT-01` | [`orders.md`](./orders.md) | `POST` | `/v1/orders` | Yes (Customer) | Create and schedule a new order |
| `FEAT-01` | [`orders.md`](./orders.md) | `GET` | `/v1/orders/:id` | Yes | Fetch order status and live tracking |
````
