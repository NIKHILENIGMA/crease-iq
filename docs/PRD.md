# Product Requirements Document (PRD): Cricket Performance Tracker & Live Scorer

## 1. Executive Summary & Problem-Solution Fit
- **Problem Statement:** Cricket coaches lack an easy way to capture granular, ball-by-ball match data on the ground and convert it into actionable team and player analytics without manual post-match spreadsheets or exposing sensitive teammate statistics to players.
- **Target Value Proposition:** A mobile-first cricket scoring and performance breakdown platform where teams score matches ball-by-ball—even with spotty ground connectivity—and automatically generate role-restricted analytics for coaches and private personal dashboards for players.
- **Business Model Archetype:** Multi-Tenant Sports Team SaaS (Cricket Operations & Performance Analytics)

---

## 2. Actor x Surface Matrix & Scale Profile

### 2.1 Actor & Client Surface Matrix
| Actor / Persona | Client Surface | Primary Responsibility | Key Operational Need |
|---|---|---|---|
| **Coach (Admin)** | Mobile-First Web App + Desktop Dashboard | Create/manage teams, onboard players, assign roles, configure matches, end/abandon matches, fix last-delivery errors, and review full squad analytics. | Zero-friction squad setup, accurate ball-by-ball data, and deep phase/form insights across every player. |
| **Scorer** | Mobile-First Web App (Installable PWA) | Score both innings ball-by-ball (striker, non-striker, bowler, runs, extras, wickets, fielding credits) live at the ground. | One-tap speed, undo/strike-swap, and reliable offline caching when mobile signal drops. |
| **Player (Default)** | Mobile-First Web App | Join teams via invite/claim links, follow live team scores, and review personal batting, bowling, and fielding statistics. | Clear view of team results and personal form trends without clutter or access to teammates' private stats. |

### 2.2 Role & Privacy Matrix
| Capability | Coach (Admin) | Scorer | Player (Default) |
|---|---|---|---|
| Create/manage team, logo & roster | Yes | No | No |
| Grant/revoke `Scorer` role | Yes | No | No |
| Create/configure match & squad | Yes | No | No |
| Live ball-by-ball scoring & undo | Yes | Yes | No |
| End/abandon match early & edit last delivery | Yes | No | No |
| View live & completed team score | Yes | Yes | Yes |
| View own individual stats & trends | Yes | Yes | Yes |
| View teammates' individual stats | Yes | No | No |

### 2.3 Scale, Concurrency & Data Profile
- **Target Scale Tier:** Case 1: 1–10k Users (Day 1 baseline for local clubs, cricket academies, and coaching groups).
- **Peak Traffic & Operational Shape:** Weekend and evening match spikes with dozens of concurrent live matches, bursty ball-by-ball writes (~1 event every 20–40 seconds per active match), and frequent live scoreboard reads.
- **Data & Compliance Sensitivity:** Strict multi-tenant team isolation and role-based stat privacy (players must never be able to query or view teammates' individual performance metrics).

### 2.4 Ground Ergonomics & Installability
- **Mobile-First Scoring Surface:** Primary scoring controls (runs `0–6`, extras, wicket, undo, strike swap) must be reachable with one thumb on a smartphone screen in bright outdoor conditions.
- **Installable PWA Experience:** Scorers and players can install the web app to their phone home screen for quick launch at the ground.

---

## 3. Master Feature Registry

Every feature is classified by strict priority:
- **`P0 (MVP)`**: Core functionality required to launch the end-to-end value loop (strictly capped at 5 features).
- **`P1 (Fast-Follow)`**: High-value enhancements scheduled immediately after MVP validation.
- **`P2 (Backlog / Future)`**: Desirable ideas deferred until post-launch demand is confirmed.

| Feature ID | Surface / Actor | Feature Name | Priority | User Story | Acceptance Criteria (Max 3 Gherkin Bullets) | Edge Cases & Constraints (Max 2) | Status |
|---|---|---|---|---|---|---|---|
| `FEAT-01` | `[Coach / Player]` | Multi-Team Setup, Onboarding & Team Roles | **P0 (MVP)** | As a Coach, I want to create teams, onboard players, and assign independent team roles so that my squad and scorers can operate securely. | • **Given** an authenticated Coach, **When** they create a team with a name and optional logo, **Then** the team is isolated and ready for roster setup.<br>• **Given** a Coach on a team, **When** they add existing players, generate a player claim/login link, or share a team join link, **Then** players join with the default `Player` role and inherit any pre-scored stats.<br>• **Given** a team member, **When** the Coach grants or revokes the `Scorer` role, **Then** that member can immediately score any team match without per-match assignment. | • Claim links must expire and be single-use; revoking a `Scorer` role must block subsequent scoring writes.<br>• A single Coach account can own multiple teams, and a user can hold different roles across different teams. | `Planned` |
| `FEAT-02` | `[Coach]` | Match Setup & Flexible Format Configuration | **P0 (MVP)** | As a Coach, I want to configure match overs, custom phases, playing squad, and opponent mode so that any match type is tracked accurately. | • **Given** a Coach creating a match, **When** they select 5, 10, 20, 50, or custom overs and define custom over-phase boundaries, **Then** the match saves without hardcoded powerplay rules.<br>• **Given** a match setup, **When** the Coach selects a flexible playing squad (e.g., 9, 10, 11+ players) and chooses External Opponent (placeholder names) or Intra-Squad Practice (two internal sides), **Then** both innings are configured for scoring. | • Phase boundaries must be contiguous and not exceed the configured total overs.<br>• Intra-squad practice matches must attribute batting, bowling, and fielding events from both sides to each player's personal stats. | `Planned` |
| `FEAT-03` | `[Scorer / Coach]` | Mobile-First Live Ball-by-Ball Scorer (Offline-Capable) | **P0 (MVP)** | As a Scorer, I want to record every delivery quickly—even offline—so that match performance is captured without slowing down play. | • **Given** a live match, **When** the Scorer records runs, extras (wide, no-ball, bye, leg-bye), wickets with fielding credits (catch, run-out), or retire-hurt, **Then** striker/non-striker rotation and totals update immediately.<br>• **Given** a scoring mistake or signal drop, **When** the Scorer taps Undo or records balls offline, **Then** events save locally first and auto-sync in order once connectivity returns.<br>• **Given** an active or completed match, **When** only the Coach triggers end/abandon match or edits the last delivery, **Then** match status or the last delivery updates cleanly. | • Offline sync must be idempotent so reconnecting never duplicates balls.<br>• Only the `Coach` (not `Scorer`) can end/abandon a match early or edit a completed match's last delivery. | `Planned` |
| `FEAT-04` | `[Player / Coach]` | Live Match Scoreboard & Privacy-Enforced Scorecard | **P0 (MVP)** | As a Player, I want to follow live team scores and view my own match scorecard so that I stay engaged without seeing teammates' private stats. | • **Given** a `LIVE` or `COMPLETED` match, **When** any team member opens the match page, **Then** they see the live/final team score, overs, and match status.<br>• **Given** a `Player` viewing a scorecard, **When** the scorecard loads, **Then** only team totals and that player's own batting, bowling, and fielding lines are returned.<br>• **Given** a `Coach` viewing a scorecard, **When** the scorecard loads, **Then** all players' individual stat lines are visible. | • Privacy filtering must be enforced server-side on all scorecard responses, never hidden solely in the UI.<br>• If a player's session expires while viewing a live match, no teammate stats may leak in cached payloads. | `Planned` |
| `FEAT-05` | `[Coach / Player]` | Role-Restricted Cricket Analytics Dashboard | **P0 (MVP)** | As a Coach, I want ball-by-ball analytics across batting, bowling, fielding, phases, and form trends so that I can make data-driven coaching decisions. | • **Given** a Coach opening Analytics, **When** they filter by team, player, or match, **Then** they see Batting (Runs, Avg, SR, Boundary %, Dot-ball %, Dismissal types, Phase-wise SR), Bowling (Overs, Wickets, Economy, Dot-ball %, Extras, Phase-wise Economy), and Fielding (Catches, Run-outs).<br>• **Given** match and historical data, **When** viewing trends, **Then** an over-by-over run-rate worm and player form across the last *N* matches render clearly.<br>• **Given** a Player opening Analytics, **When** data loads, **Then** only their own metrics and personal form trends are displayed. | • Custom match phases must aggregate correctly even when different matches use different over counts.<br>• Wides and no-balls must follow cricket scoring rules for batter balls-faced vs. bowler extras conceded. | `Planned` |
| `FEAT-06` | `[All Users]` | User Settings & Global Cricket Profile | **P0 (Pre-Launch)** | As a user, I want a sectioned `/settings` page to manage my profile, global cricket role, email preferences, and password so my identity and preferences stay consistent across teams. | • **Given** an authenticated user on `/settings`, **When** they update their name, profile picture (Cloudinary), or global playing role (`batsman`, `bowler`, `all_rounder`, `wicketkeeper`) and styles, **Then** their profile updates across all teams and scorer filters.<br>• **Given** the Notifications or Security section, **When** the user toggles email notifications (default ON) or changes their password, **Then** preferences and credentials persist immediately. | • Cricket role and batting/bowling styles are global per user and sync to their team `player_profiles`.<br>• Password change requires current password verification. | `Planned` |
| `FEAT-07` | `[Coach]` | Roster Removal & Match Soft-Delete | **P0 (Pre-Launch)** | As a Coach, I want to kick a player from the roster and soft-delete non-live matches so that I can keep my team and schedule clean without losing historical integrity. | • **Given** a Coach on the roster, **When** they kick a player, **Then** team access is revoked immediately while preserving past match scorecard stats and allowing future re-joins.<br>• **Given** a Coach on the matches list, **When** they delete a `scheduled`, `completed`, or `abandoned` match, **Then** it is soft-deleted (`deletedAt`) and excluded from lists, scoreboards, and analytics. | • A Coach cannot kick themselves; `live` matches cannot be deleted until ended or abandoned.<br>• Soft-deleted matches remain recoverable in the database. | `Planned` |
| `FEAT-08` | `[Coach / Player]` | Team Events & Match-Day Schedule Board | **P0 (Pre-Launch)** | As a Coach, I want to post team events with title, venue, and date/time so players can see upcoming match days and turf bookings in one place. | • **Given** a Coach on `/teams/[teamId]/events`, **When** they create, edit, or delete an event (`title`, `venue`, `eventAt`), **Then** the team's event board updates immediately.<br>• **Given** a Player or Scorer on `/teams/[teamId]/events`, **When** they open the Events tab, **Then** they see upcoming and past events in a strictly read-only view. | • Only `Coach` can create, edit, or delete events; players have no RSVP or write actions.<br>• Events are strictly isolated per team. | `Planned` |
| `FEAT-09` | `[Coach]` | Coach-to-Player Email Messaging | **P0 (Pre-Launch)** | As a Coach, I want to send one-way emails to all or selected players from the app so I can share important updates directly to their inbox. | • **Given** a Coach in the team messaging section or clicking a player's quick-message action, **When** they enter Subject and Message and select All or specific players, **Then** one-way (`no-reply`) emails are sent via Resend to recipients with email notifications enabled.<br>• **Given** sent emails, **When** the Coach views the messaging section, **Then** a per-team sent log (`team_email_logs`) shows past messages, recipient counts, and status. | • Strictly one-way (`no-reply`); players who disabled email notifications in `/settings` are skipped.<br>• Email logs are isolated per team. | `Planned` |

---

## 4. Core End-to-End Workflows

### 4.1 Primary Value Loop (Setup -> Live Scoring -> Analytics)
1. **Team & Squad Setup (`[Coach]`):**
   - Coach signs up, creates a team (name + optional logo), and adds players to the roster.
   - Coach shares a team join link or player-specific claim/login link so players can access their accounts.
   - Coach optionally grants the independent `Scorer` role to designated team members.
2. **Match Configuration (`[Coach]`):**
   - Coach creates a match, selects total overs (5, 10, 20, 50, or custom), and defines custom phase boundaries.
   - Coach picks the playing squad (e.g., 9, 10, 11+ players) and chooses External Opponent (placeholder names) or Intra-Squad Practice (two sides).
3. **Ball-by-Ball Live Scoring (`[Scorer / Coach]`):**
   - At the ground, the Scorer records both innings ball-by-ball on a mobile-first interface (striker, non-striker, bowler, runs, extras, wickets, fielding credits, retire hurt).
   - Deliveries save locally first when signal drops and sync automatically in sequence once connectivity returns.
4. **Live Viewing & Match Closure (`[Player / Coach]`):**
   - All team members follow the live team score on the match page during play.
   - Once both innings conclude (or the Coach manually ends/abandons the match), the match becomes `COMPLETED`, and the Coach can correct a last-delivery mistake if needed.
5. **Performance Breakdown (`[Coach / Player]`):**
   - The Coach reviews full squad phase-wise stats, dismissal breakdowns, fielding credits, run-rate worms, and form trends.
   - Each Player privately reviews their own batting, bowling, fielding stats, and last-*N*-matches form without seeing teammates' individual stats.

### 4.2 Player Claim & Invite Onboarding Flow
1. **Pre-Scored Shadow Profile (`[Coach]` -> `[Player]`):**
   - Coach creates a player profile so they can score the player immediately, even before the player registers.
   - Coach copies a single-use claim link; when the player opens it and completes signup, all previously scored deliveries automatically link to their account.
2. **Open Team Invite (`[Coach]` -> `[Player]`):**
   - Coach shares a revocable team invite link; new or existing users join the team with the default `Player` role.

### 4.3 Offline Scorer & Sync Recovery Flow
1. **Local-First Capture (`[Scorer]`):**
   - Each scored delivery is assigned a client sequence ID and stored locally before network dispatch.
2. **Reconnection & Idempotent Sync (`[Scorer]`):**
   - When connectivity resumes, queued deliveries flush in order without duplicating balls or losing local state if the session needs refreshing.

### 4.4 Cricket Scoring & Stat Attribution Rules
1. **Deliveries & Extras:**
   - **Legal Balls:** Normal deliveries, byes, and leg-byes increment the over ball count and batter balls faced (byes/leg-byes do not credit batter runs).
   - **Wides & No-Balls:** Do not count toward the 6 legal balls in an over; wides do not count as batter balls faced, while runs off the bat on a no-ball credit the batter and the no-ball penalty credits bowler extras.
2. **Dismissals, Retire Hurt & Fielding:**
   - **Wickets:** Credit the bowler (except run-outs) and capture fielding credits (catcher or run-out fielder).
   - **Retire Hurt:** Batter leaves the crease without incrementing the wicket count and may return to bat later in the innings.
3. **Custom Phases:**
   - Every delivery is tagged with its over number, mapping directly to the Coach's per-match phase boundaries for phase-wise Strike Rate and Economy calculations.
4. **Opponent Placeholders vs. Intra-Squad Practice:**
   - External opponent players are lightweight match-scoped placeholders (no user accounts required); intra-squad practice matches map both sides to real team roster profiles.

### 4.5 MVP 1 Analytics Metric Definitions
- **Batting Metrics:**
  - **Runs & Average:** Total runs scored and runs per dismissal across selected matches.
  - **Strike Rate (SR):** `(Runs / Legal Balls Faced) * 100`, broken down overall and per custom match phase.
  - **Boundary % & Dot-Ball %:** Share of runs from `4s`/`6s` and percentage of legal deliveries resulting in `0` runs.
  - **Dismissal Types:** Breakdown of Caught, Bowled, LBW, Run-out, Stumped, and Not Out.
- **Bowling Metrics:**
  - **Overs & Wickets:** Legal overs bowled (`overs.balls`) and wickets credited to the bowler.
  - **Economy Rate:** `Runs Conceded / Overs Bowled`, broken down overall and per custom match phase.
  - **Dot-Ball % & Extras:** Percentage of dot deliveries bowled and extras conceded (Wides, No-balls).
- **Fielding Metrics:**
  - **Catches & Run-outs:** Total catches taken and run-outs effected per player.
- **Match & Form Trends:**
  - **Over-by-Over Run-Rate Worm:** Cumulative run-rate progression across both innings of a match.
  - **Last *N* Matches Form:** Rolling player batting/bowling trend across recent matches (Coach sees all players; Player sees own trend).

---

## 5. Explicit Non-Goals (Out of Scope for v1)
- **No Teammate Stat Comparisons for Players:** Players cannot view teammates' individual stats, leaderboards, or rankings in v1.
- **No Post-Match Coaching Notes in MVP:** Coach-to-player written feedback is deferred to `P1 (Fast-Follow)`.
- **No Public Spectator Portal / Tournament Brackets:** Matches and stats are private to authenticated team members.
- **No Rigid Hardcoded Powerplay Rules:** All phase analytics rely solely on the Coach's custom per-match over boundaries.

---

## 6. Success Metrics (KPIs) & Product Risks

### 6.1 Key Performance Indicators
- **Primary North Star Metric:** Completed matches with ≥90% ball-by-ball coverage per active team per month.
- **Activation & Onboarding Target:** >80% of invited/claimed players activate their account within 7 days of receiving a link.
- **Reliability Target:** 0% lost or duplicated deliveries during offline-to-online scorer syncs.

### 6.2 Product & Operational Risks
| Risk / Uncertainty | Impact | Mitigation Strategy | Status |
|---|---|---|---|
| **Offline sync conflicts or duplicate balls** when signal drops at the ground | `High` | Assign client-generated monotonic sequence IDs per delivery and enforce idempotent server ingestion. | `Open` |
| **Accidental leakage of teammate stats** on shared match scorecards or API responses | `High` | Enforce role-based projection on every scorecard and analytics endpoint before data leaves the server. | `Open` |
| **Live scoring abandonment** if ball entry feels too slow during fast overs | `Medium` | Design mobile-first one-tap run/extra buttons, automatic strike rotation, and instant undo. | `Open` |
| **Unauthorized match termination or role abuse** | `Medium` | Restrict early match end/abandon and last-delivery edits strictly to `Coach`; allow instant `Scorer` revocation. | `Open` |

### 6.3 MVP 1 Launch Readiness Checklist
- **Multi-Tenant Isolation:** Verified zero cross-team data leakage across Coach, Scorer, and Player roles.
- **Privacy Enforcement:** Verified that `Player` API responses contain zero teammate individual stat rows on both live and completed matches.
- **Offline Ground Test:** Verified a full 20-over match can be scored with intermittent offline periods and synced with zero lost or duplicated balls.
- **Analytics Accuracy:** Verified batting, bowling, fielding, phase-wise metrics, run-rate worm, and last-*N*-match form trends against manual scorecard calculations.
