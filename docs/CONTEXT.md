# Product Context: Cricket Performance Tracker & Live Scorer

## 1. Vision & Core Loop
A multi-team **cricket performance breakdown and live scoring** web application. Teams score matches ball-by-ball on the ground, and the application turns that granular event data into coaching analytics and individual performance tracking—with strict role-based privacy between coaches and players.

**Core Loop:** Live/Match Scorer → Ball-by-Ball Event Storage → Role-Restricted Analytics & Statistics

---

## 2. Teams, Onboarding & Roles

### Multi-Team Support
- Multiple coaches/admins can sign up and manage their own isolated teams/clubs.
- An Admin/Coach can create **one or multiple teams**, each with a **team name** and **optional logo**.

### Player Onboarding
- Coaches can:
  - Add existing players to a team.
  - Create new player accounts/profiles and share a direct login link.
  - Share a team invite/join link.
- Before a match, the Coach/Admin selects the **playing squad** (flexible size: e.g., Playing 9, 10, 11+).

### Team-Level Roles
- **Coach (Admin):** Full control over team setup, roster, role assignments, match creation, live scoring, and full squad analytics.
- **Scorer:** An **independent team-level role** (not tied to a single match session). The Coach/Admin can grant or revoke the `Scorer` role for any member at any time, allowing them to score matches for the team.
- **Player (Default):** Views live/completed team match scores and their own personal performance statistics.

---

## 3. Privacy & Visibility Rules
- **Live & Post-Match Scoreboard:** All team members can view the **live team score** on the match page while a match is in progress, as well as after completion.
- **Strict Individual Stats Privacy:**
  - **Players** can see **team-level performance** and **only their own** individual batting, bowling, and fielding statistics. They **cannot** view teammates' individual stats.
  - **Coaches/Admins** can view **all players' detailed individual stats** and squad-wide breakdowns.

---

## 4. Match Setup & Live Scorer

### Formats & Match Types
- **Flexible Overs:** Supports 5, 10, 20, 50, or custom over limits.
- **Both Innings:** Scores both innings of a match.
- **Opponents & Practice Matches:**
  - **External Opponents:** Quick placeholder players for opponent teams (no accounts required).
  - **Intra-Squad Practice Matches:** Team players split into two sides so both sides' contributions are tracked in their personal stats.
- **Custom Match Phases:** No rigid powerplay rules; the Admin defines custom over boundaries when creating a match (e.g., Phase 1: Overs 1–4, Phase 2: Overs 5–12, Phase 3: Overs 13–20).

### Ball-by-Ball Tracking
- Tracks **striker**, **non-striker**, **bowler**, **runs**, **extras** (wides, no-balls, byes, leg-byes), **wickets**, and **fielding credits** (catches, run-outs).
- Supports **undo/edit last ball**, **manual/automatic strike rotation**, and **retire hurt** (batter can leave crease and return later).
- **Match Lifecycle Control:** Only the **Admin (Coach)** can manually end or abandon a match early; Coaches can also fix mistakes on the last delivery.

### Ground Reliability (Offline Caching)
- **Offline-friendly local caching + auto-sync:** Scored balls are saved locally on the scorer's device first for instant response and synced to the server automatically when network connectivity is available.

---

## 5. MVP 1 Analytics & Statistics
- **Batting:** Runs, Average, Strike Rate, Boundary %, Dot-ball %, Dismissal types (Caught, Bowled, LBW, Run-out, etc.), Phase-wise Strike Rate.
- **Bowling:** Overs, Wickets, Economy, Dot-ball %, Extras conceded (Wides, No-balls), Phase-wise Economy.
- **Fielding:** Catches, Run-outs.
- **Match & Form Trends:** Over-by-over run-rate worm / progression, and player form across the last *N* matches.

---

## 6. Out of Scope for MVP 1 (Future)
- **Coaching Notes:** Post-match coach notes and player feedback.

---

## 7. Technical Stack
- **Platform:** Web-based, **mobile-first** application with a **PWA Web App Manifest** (installable on phones/tablets at the ground, responsive on desktop)
- **Framework:** Next.js (Full-stack React + App Router / API Routes)
- **Styling & UI:** Tailwind CSS + shadcn/ui (reusable accessible components + **shadcn/ui Charts / Recharts** for analytics)
- **Database & ORM:** NeonDB (Serverless Postgres) + Drizzle ORM
- **Authentication & Multi-Team RBAC:** Better Auth (with Drizzle adapter + Organizations plugin for multi-team management, custom roles `coach` / `scorer` / `player`, and invite/claim links)
- **Email Provider:** Resend (for password resets and email-based invites)
- **Image Storage:** Cloudinary (for team logos)
- **Offline Scorer Caching:** Browser-local persistence (`IndexedDB`) with automatic background sync when connectivity returns
- **Live Scoreboard Updates:** Smart polling (e.g., TanStack Query / SWR) while a match is `LIVE`
