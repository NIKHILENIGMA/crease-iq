# Code & Architecture Standards

1. **Strict Type Safety:** Never use `any`, unsafe `as unknown as T` casts, or untyped dictionaries. All external inputs (HTTP bodies, query params, env vars, offline sync payloads) must be validated at the boundary using `zod`.
2. **Layer Boundaries:**
   - Next.js Route Handlers (`/api/v1/*`) handle HTTP parsing, Better Auth session & team-role guards, server-side `player` privacy projection, and status codes only.
   - Domain Services (`src/lib/services/*`) contain cricket scoring rules, stat calculations, and Drizzle transactions.
   - Frontend components (`src/components/*`) must never contain raw SQL or bypass role-based API projections.
3. **Privacy & Idempotency:**
   - Never rely solely on UI hiding for `player` stat privacy; filter teammate individual stats on the server before returning JSON.
   - Enforce idempotency (`client_event_id`) on offline ball-by-ball delivery syncs, and store timestamps in UTC ISO-8601.
