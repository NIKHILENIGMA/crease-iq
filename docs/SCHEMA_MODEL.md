# Data Model & Schema Specifications: Cricket Performance Tracker & Live Scorer

- **Overview:** [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md)
- **ORM & Database:** Drizzle ORM on NeonDB (PostgreSQL)

---

## 1. Entity Relationship Diagram (`erDiagram`)

```mermaid
erDiagram
  USERS ||--o{ TEAM_MEMBERS : belongs_to
  TEAMS ||--o{ TEAM_MEMBERS : has
  TEAMS ||--o{ PLAYER_PROFILES : owns
  USERS ||--o{ PLAYER_PROFILES : claims
  PLAYER_PROFILES ||--o{ PLAYER_CLAIM_TOKENS : has
  TEAMS ||--o{ TEAM_INVITE_LINKS : issues

  TEAMS ||--o{ MATCHES : hosts
  MATCHES ||--o{ MATCH_PHASES : defines
  MATCHES ||--o{ MATCH_SQUADS : selects
  PLAYER_PROFILES ||--o{ MATCH_SQUADS : participates
  MATCHES ||--o{ INNINGS : contains
  INNINGS ||--o{ DELIVERIES : records

  MATCH_SQUADS ||--o{ DELIVERIES : striker
  MATCH_SQUADS ||--o{ DELIVERIES : non_striker
  MATCH_SQUADS ||--o{ DELIVERIES : bowler
  MATCH_SQUADS ||--o{ DELIVERIES : fielder

  TEAMS ||--o{ TEAM_EVENTS : schedules
  TEAMS ||--o{ TEAM_EMAIL_LOGS : sends
```

---

## 2. Enums

| Enum Name | Values | Usage |
|---|---|---|
| `team_role` | `coach`, `scorer`, `player` | Team-level RBAC role (Better Auth organization member role). |
| `match_type` | `external`, `intra_squad` | Distinguishes external opponent matches from intra-squad practice matches. |
| `match_status` | `scheduled`, `live`, `completed`, `abandoned` | Controls live polling, scoring permissions, and early Coach termination. |
| `innings_side` | `home`, `away`, `squad_a`, `squad_b` | Identifies batting/bowling sides across external and intra-squad matches. |
| `extra_type` | `none`, `wide`, `no_ball`, `bye`, `leg_bye` | Determines legal-ball count, batter balls faced, and bowler extras. |
| `wicket_type` | `none`, `bowled`, `caught`, `lbw`, `run_out`, `stumped`, `hit_wicket`, `retired_hurt` | Tracks dismissal attribution; `retired_hurt` does not increment team wickets. |
| `playing_role` | `batsman`, `bowler`, `all_rounder`, `wicketkeeper` | Global cricket role on user profile, synced to `player_profiles` for roster and scorer filtering. |

---

## 3. Database Table Specifications & Constraints

### 3.1 Auth & Multi-Team Tables (Better Auth + Drizzle Adapter)
*(Better Auth manages `users`, `sessions`, `accounts`, `verifications`, and `organization` / `member` tables; below are the domain-mapped columns & extensions.)*

| Table Name | Columns & Types | Constraints | Indexes | Foreign Keys & Cascade Rules | Audit Columns |
|---|---|---|---|---|---|
| `users` | `id (uuid PK)`, `email (text)`, `name (text)`, `email_verified (bool)`, `image (text)`, `playing_role (playing_role NULL)`, `batting_style (text NULL)`, `bowling_style (text NULL)`, `email_notifications_enabled (bool DEFAULT true)` | `UNIQUE(email)` | `UNIQUE(email)` | None | `created_at`, `updated_at` |
| `teams` *(BA `organization`)* | `id (uuid PK)`, `name (text)`, `slug (text)`, `logo_url (text NULL)` | `LENGTH(name) BETWEEN 2 AND 80` | `UNIQUE(slug)` | None | `created_at`, `updated_at` |
| `team_members` *(BA `member`)* | `id (uuid PK)`, `team_id (uuid)`, `user_id (uuid)`, `role (team_role)` | `UNIQUE(team_id, user_id)` | `INDEX(team_id, role)`, `INDEX(user_id)` | `team_id -> teams.id (CASCADE)`, `user_id -> users.id (CASCADE)` | `created_at`, `updated_at` |
| `team_invite_links` | `id (uuid PK)`, `team_id (uuid)`, `token_hash (text)`, `created_by (uuid)`, `expires_at (timestamptz)`, `revoked_at (timestamptz NULL)` | `UNIQUE(token_hash)` | `INDEX(team_id)` | `team_id -> teams.id (CASCADE)`, `created_by -> users.id (RESTRICT)` | `created_at` |

### 3.2 Player Profiles & Claim Links

| Table Name | Columns & Types | Constraints | Indexes | Foreign Keys & Cascade Rules | Audit Columns |
|---|---|---|---|---|---|
| `player_profiles` | `id (uuid PK)`, `team_id (uuid)`, `user_id (uuid NULL)`, `display_name (text)`, `jersey_number (int NULL)`, `playing_role (playing_role NULL)`, `batting_style (text NULL)`, `bowling_style (text NULL)`, `is_active (bool)` | `UNIQUE(team_id, user_id)` *(when `user_id IS NOT NULL`)* | `INDEX(team_id, is_active)`, `INDEX(user_id)` | `team_id -> teams.id (CASCADE)`, `user_id -> users.id (SET NULL)` | `created_at`, `updated_at` |
| `player_claim_tokens` | `id (uuid PK)`, `player_profile_id (uuid)`, `token_hash (text)`, `expires_at (timestamptz)`, `used_at (timestamptz NULL)` | `UNIQUE(token_hash)` | `INDEX(player_profile_id)` | `player_profile_id -> player_profiles.id (CASCADE)` | `created_at` |

### 3.3 Matches, Phases, Squads & Innings

| Table Name | Columns & Types | Constraints | Indexes | Foreign Keys & Cascade Rules | Audit Columns |
|---|---|---|---|---|---|
| `matches` | `id (uuid PK)`, `team_id (uuid)`, `title (text)`, `match_type (match_type)`, `opponent_name (text NULL)`, `overs_limit (int)`, `status (match_status)`, `match_date (date)`, `created_by (uuid)`, `ended_by (uuid NULL)`, `deleted_at (timestamptz NULL)` | `overs_limit BETWEEN 1 AND 100` | `INDEX(team_id, match_date DESC)`, `INDEX(team_id, status)`, `INDEX(team_id, deleted_at)` | `team_id -> teams.id (CASCADE)`, `created_by -> users.id (RESTRICT)` | `created_at`, `updated_at` |
| `match_phases` | `id (uuid PK)`, `match_id (uuid)`, `name (text)`, `start_over (int)`, `end_over (int)`, `sort_order (int)` | `start_over >= 1 AND end_over >= start_over` | `INDEX(match_id, sort_order)` | `match_id -> matches.id (CASCADE)` | `created_at` |
| `match_squads` | `id (uuid PK)`, `match_id (uuid)`, `side (innings_side)`, `player_profile_id (uuid NULL)`, `placeholder_name (text NULL)`, `batting_order (int NULL)` | `CHECK(player_profile_id IS NOT NULL OR placeholder_name IS NOT NULL)` | `INDEX(match_id, side)` | `match_id -> matches.id (CASCADE)`, `player_profile_id -> player_profiles.id (RESTRICT)` | `created_at` |
| `innings` | `id (uuid PK)`, `match_id (uuid)`, `innings_number (int)`, `batting_side (innings_side)`, `bowling_side (innings_side)`, `total_runs (int)`, `total_wickets (int)`, `legal_balls (int)`, `is_completed (bool)` | `UNIQUE(match_id, innings_number)`, `innings_number IN (1, 2)` | `INDEX(match_id)` | `match_id -> matches.id (CASCADE)` | `created_at`, `updated_at` |

### 3.4 Ball-by-Ball Deliveries (Core Event Log)

| Table Name | Columns & Types | Constraints | Indexes | Foreign Keys & Cascade Rules | Audit Columns |
|---|---|---|---|---|---|
| `deliveries` | `id (uuid PK)`, `innings_id (uuid)`, `client_event_id (uuid)`, `sequence_number (int)`, `over_number (int)`, `ball_in_over (int)`, `striker_squad_id (uuid)`, `non_striker_squad_id (uuid)`, `bowler_squad_id (uuid)`, `runs_batter (int)`, `runs_extras (int)`, `extra_type (extra_type)`, `wicket_type (wicket_type)`, `dismissed_squad_id (uuid NULL)`, `fielder_squad_id (uuid NULL)`, `is_legal_delivery (bool)`, `is_deleted (bool)` | `UNIQUE(client_event_id)`, `UNIQUE(innings_id, sequence_number)`, `runs_batter >= 0`, `runs_extras >= 0` | `INDEX(innings_id, sequence_number)`, `INDEX(striker_squad_id)`, `INDEX(bowler_squad_id)`, `INDEX(fielder_squad_id)` | `innings_id -> innings.id (CASCADE)`, `striker/non_striker/bowler/dismissed/fielder -> match_squads.id (RESTRICT)` | `created_at`, `updated_at` |

> **Design Note:** `deliveries` uses `is_deleted` (soft delete for live Undo) and `updated_at` (for Coach last-delivery correction), while `innings` caches aggregate totals (`total_runs`, `total_wickets`, `legal_balls`) updated transactionally on each delivery write/undo for fast live scoreboard polling.

### 3.5 Team Events & Email Logs

| Table Name | Columns & Types | Constraints | Indexes | Foreign Keys & Cascade Rules | Audit Columns |
|---|---|---|---|---|---|
| `team_events` | `id (uuid PK)`, `team_id (uuid)`, `title (text)`, `venue (text)`, `event_at (timestamptz)`, `created_by (uuid)` | `LENGTH(title) BETWEEN 2 AND 120`, `LENGTH(venue) BETWEEN 2 AND 160` | `INDEX(team_id, event_at)` | `team_id -> teams.id (CASCADE)`, `created_by -> users.id (RESTRICT)` | `created_at`, `updated_at` |
| `team_email_logs` | `id (uuid PK)`, `team_id (uuid)`, `sender_user_id (uuid)`, `subject (text)`, `body (text)`, `recipient_count (int)`, `recipient_emails (jsonb)`, `status (text)` | `recipient_count >= 0` | `INDEX(team_id, created_at DESC)` | `team_id -> teams.id (CASCADE)`, `sender_user_id -> users.id (RESTRICT)` | `created_at` |
