# API Contracts Index: Cricket Performance Tracker & Live Scorer

- **Overview:** [`docs/ARCHITECTURE.md`](./ARCHITECTURE.md)
- **Base Path:** `/api/v1` (Auth endpoints served by Better Auth at `/api/auth/*`)
- **Success Envelope:** `{ "data": <payload> }`
- **Error Envelope:** `{ "error": { "code": "<ERROR_CODE>", "message": "<human-readable>", "details?": <validation-issues> } }`

---

## Global Auth & Privacy Rules
1. **Authentication:** Every `/api/v1/*` route (except public invite/claim token preview) requires a valid Better Auth session cookie (`401 UNAUTHORIZED` otherwise).
2. **Team Membership Guard:** Every team-scoped route verifies the caller's membership in `team_members` (`403 FORBIDDEN` if not a member or insufficient role).
3. **Server-Side Privacy Projection:** On scorecard and analytics endpoints, if `caller.role === 'player'`, the server filters individual player stat arrays to include **only** the caller's `player_profile_id` before serializing the JSON response.

---

## Endpoint Registry by Domain

| Feature ID | Domain Spec | Method | Endpoint Path | Allowed Roles | Summary |
|---|---|---|---|---|---|
| `FEAT-01` | [`teams.md`](./teams.md) | `POST` | `/api/v1/teams` | Authenticated User | Create a new team (name + optional Cloudinary logo URL) as `coach` |
| `FEAT-01` | [`teams.md`](./teams.md) | `GET` | `/api/v1/teams` | Authenticated User | List teams the user belongs to with their role in each |
| `FEAT-01` | [`teams.md`](./teams.md) | `POST` | `/api/v1/teams/:teamId/players` | `coach` | Create a shadow player profile or link an existing user |
| `FEAT-01` | [`teams.md`](./teams.md) | `POST` | `/api/v1/teams/:teamId/invites` | `coach` | Generate a revocable team join link or single-use player claim link |
| `FEAT-01` | [`teams.md`](./teams.md) | `POST` | `/api/v1/invites/accept` | Authenticated User | Accept a team invite or claim a pre-scored player profile |
| `FEAT-01` | [`teams.md`](./teams.md) | `PATCH` | `/api/v1/teams/:teamId/members/:memberId/role` | `coach` | Grant or revoke `scorer` / `player` / `coach` role |
| `FEAT-01` | [`teams.md`](./teams.md) | `POST` | `/api/v1/uploads/logo-signature` | `coach` | Generate signed Cloudinary upload parameters for team logo |
| `FEAT-02` | [`matches.md`](./matches.md) | `POST` | `/api/v1/teams/:teamId/matches` | `coach` | Create match (overs, custom phases, external/intra-squad, playing squad) |
| `FEAT-02` | [`matches.md`](./matches.md) | `GET` | `/api/v1/teams/:teamId/matches` | `coach`, `scorer`, `player` | List team matches with status and summary score |
| `FEAT-02` | [`matches.md`](./matches.md) | `PATCH` | `/api/v1/matches/:matchId/status` | `coach` | Start match (`live`), or manually end/abandon match early |
| `FEAT-03` | [`scoring.md`](./scoring.md) | `POST` | `/api/v1/matches/:matchId/innings/:inningsId/deliveries/sync` | `coach`, `scorer` | Idempotent batch/single delivery sync from offline `IndexedDB` queue |
| `FEAT-03` | [`scoring.md`](./scoring.md) | `POST` | `/api/v1/matches/:matchId/innings/:inningsId/undo` | `coach`, `scorer` | Soft-delete the latest delivery and recalculate innings totals |
| `FEAT-03` | [`scoring.md`](./scoring.md) | `PATCH` | `/api/v1/matches/:matchId/innings/:inningsId/last-delivery` | `coach` | Coach-only correction of the last delivery |
| `FEAT-04` | [`matches.md`](./matches.md) | `GET` | `/api/v1/matches/:matchId/live` | `coach`, `scorer`, `player` | Live scoreboard state (team score, overs, current batters/bowler) |
| `FEAT-04` | [`matches.md`](./matches.md) | `GET` | `/api/v1/matches/:matchId/scorecard` | `coach`, `scorer`, `player` | Match scorecard (privacy-filtered for `player` role) |
| `FEAT-05` | [`analytics.md`](./analytics.md) | `GET` | `/api/v1/teams/:teamId/analytics/overview` | `coach`, `player` | Batting, bowling, fielding & phase breakdowns (role-filtered) |
| `FEAT-05` | [`analytics.md`](./analytics.md) | `GET` | `/api/v1/teams/:teamId/analytics/trends` | `coach`, `player` | Last-*N*-matches player form & match run-rate worm data |
| `FEAT-06` | [`settings.md`](./settings.md) | `GET` | `/api/v1/settings/profile` | Authenticated User | Fetch caller's profile, global cricket role/styles & notification settings |
| `FEAT-06` | [`settings.md`](./settings.md) | `PATCH` | `/api/v1/settings/profile` | Authenticated User | Update name, avatar URL, global cricket role/styles & email notification toggle |
| `FEAT-07` | [`teams.md`](./teams.md) | `DELETE` | `/api/v1/teams/:teamId/members/:memberId` | `coach` | Kick a player/scorer from team roster while preserving historical match stats |
| `FEAT-07` | [`matches.md`](./matches.md) | `DELETE` | `/api/v1/matches/:matchId` | `coach` | Soft-delete a `scheduled`, `completed`, or `abandoned` match (`deletedAt`) |
| `FEAT-08` | [`teams.md`](./teams.md) | `GET` | `/api/v1/teams/:teamId/events` | `coach`, `scorer`, `player` | List upcoming and past team events |
| `FEAT-08` | [`teams.md`](./teams.md) | `POST` | `/api/v1/teams/:teamId/events` | `coach` | Create a team event (`title`, `venue`, `eventAt`) |
| `FEAT-08` | [`teams.md`](./teams.md) | `PATCH` | `/api/v1/teams/:teamId/events/:eventId` | `coach` | Edit a team event |
| `FEAT-08` | [`teams.md`](./teams.md) | `DELETE` | `/api/v1/teams/:teamId/events/:eventId` | `coach` | Delete a team event |
| `FEAT-09` | [`teams.md`](./teams.md) | `GET` | `/api/v1/teams/:teamId/emails` | `coach` | List per-team sent email history (`team_email_logs`) |
| `FEAT-09` | [`teams.md`](./teams.md) | `POST` | `/api/v1/teams/:teamId/emails` | `coach` | Send one-way (`no-reply`) Resend email to selected/all team players |
