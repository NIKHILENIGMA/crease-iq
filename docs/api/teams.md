# API Domain Spec: Teams, Roster & Roles (`FEAT-01`)

- **Index:** [`docs/api/README.md`](./README.md)

## Endpoints

### `POST /api/v1/teams`
- **Role:** Authenticated User (becomes `coach` of created team)
- **Request:** `{ "name": "Mumbai Strikers", "logoUrl"?: "https://res.cloudinary.com/..." }`
- **Response (`201`):** `{ "data": { "teamId": "uuid", "name": "...", "role": "coach" } }`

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
- **Role:** `coach`
- **Response (`200`):** `{ "data": { "signature": "...", "timestamp": 123456, "cloudName": "...", "apiKey": "..." } }`
