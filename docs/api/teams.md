# API Domain Spec: Teams, Roster & Roles (`FEAT-01`)

- **Index:** [`docs/api/README.md`](./README.md)

## Endpoints

### `POST /api/v1/teams`
- **Role:** Authenticated User (becomes `coach` of created team)
- **Request:** `{ "name": "Mumbai Strikers", "logoUrl"?: "https://res.cloudinary.com/..." }`
- **Response (`201`):** `{ "data": { "teamId": "uuid", "name": "...", "role": "coach" } }`

### `PATCH /api/v1/teams/:teamId`
- **Role:** `coach`
- **Request:** `{ "name"?: "Mumbai Strikers", "logoUrl"?: "https://res.cloudinary.com/..." | null }` (at least one field required)
- **Response (`200`):** `{ "data": { "teamId": "uuid", "name": "...", "slug": "...", "logoUrl": "..." | null, "role": "coach" } }`

### `POST /api/v1/teams/:teamId/players`
- **Role:** `coach`
- **Request:** `{ "displayName": "Rahul Sharma", "jerseyNumber"?: 18, "battingStyle"?: "RHB", "bowlingStyle"?: "RAM" }`
- **Behavior:** Creates a `player_profiles` row (unclaimed if no `userId` attached).

### `POST /api/v1/teams/:teamId/invites`
- **Role:** `coach`
- **Request:** `{ "type": "team_join" | "player_claim", "playerProfileId"?: "uuid" }`
- **Response (`201`):** `{ "data": { "inviteUrl": "https://.../join?token=...", "expiresAt": "ISO8601" } }`

### `POST /api/v1/invites/accept`
- **Role:** Authenticated User
- **Request:** `{ "token": "..." }`
- **Behavior:** Atomically adds `team_members` (`player` role) and links `player_profiles.user_id` if `player_claim`.

### `PATCH /api/v1/teams/:teamId/members/:memberId/role`
- **Role:** `coach`
- **Request:** `{ "role": "coach" | "scorer" | "player" }`
- **Error (`409`):** Cannot demote the last remaining `coach` of a team.

### `POST /api/v1/uploads/logo-signature`
- **Role:** Authenticated User (`coach` for team logos; any authenticated user for profile avatars)
- **Response (`200`):** `{ "data": { "signature": "...", "timestamp": 123456, "cloudName": "...", "apiKey": "..." } }`

### `DELETE /api/v1/teams/:teamId/members/:memberId` (`FEAT-07`)
- **Role:** `coach`
- **Behavior:** Removes the target `member` row from the team and marks their `player_profiles.is_active = false` (preserving historical `match_squads` and `deliveries` attribution). If the player rejoins later via an invite link, their existing `player_profile` for that team is re-activated (`is_active = true`).
- **Error (`409` / `422`):** Coach cannot kick themselves (`CONFLICT`).

### `GET /api/v1/teams/:teamId/events` (`FEAT-08`)
- **Role:** `coach`, `scorer`, `player`
- **Response (`200`):** `{ "data": { "events": [{ "id": "uuid", "title": "Sunday Turf Match", "venue": "Andheri Sports Turf", "eventAt": "ISO8601", "createdAt": "ISO8601" }] } }`

### `POST /api/v1/teams/:teamId/events` (`FEAT-08`)
- **Role:** `coach`
- **Request:** `{ "title": "Sunday Turf Match", "venue": "Andheri Sports Turf", "eventAt": "ISO8601" }`
- **Response (`201`):** `{ "data": { "event": { ... } } }`

### `PATCH /api/v1/teams/:teamId/events/:eventId` (`FEAT-08`)
- **Role:** `coach`
- **Request:** `{ "title"?: "...", "venue"?: "...", "eventAt"?: "ISO8601" }`

### `DELETE /api/v1/teams/:teamId/events/:eventId` (`FEAT-08`)
- **Role:** `coach`
- **Response (`200`):** `{ "data": { "deleted": true } }`

### `GET /api/v1/teams/:teamId/emails` (`FEAT-09`)
- **Role:** `coach`
- **Response (`200`):** `{ "data": { "logs": [{ "id": "uuid", "subject": "...", "body": "...", "recipientCount": 12, "recipientEmails": ["..."], "status": "sent", "createdAt": "ISO8601" }] } }`

### `POST /api/v1/teams/:teamId/emails` (`FEAT-09`)
- **Role:** `coach`
- **Request:** `{ "subject": "Match Reporting Time", "body": "Report by 7:30 AM...", "recipientUserIds": ["uuid"] | "all" }`
- **Behavior:** Resolves team members, filters out users with `email_notifications_enabled = false`, sends strictly one-way (`no-reply`) emails via Resend, and inserts a row into `team_email_logs`.
- **Response (`201`):** `{ "data": { "log": { ... }, "sentCount": 11, "skippedOptOutCount": 1 } }`
