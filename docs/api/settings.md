# API Domain Spec: User Settings & Global Cricket Profile (`FEAT-06`)

- **Index:** [`docs/api/README.md`](./README.md)

## Endpoints

### `GET /api/v1/settings/profile`
- **Role:** Authenticated User
- **Response (`200`):**
  ```json
  {
    "data": {
      "id": "uuid",
      "email": "player@example.com",
      "name": "Nikhil Harmalkar",
      "image": "https://res.cloudinary.com/...",
      "playingRole": "all_rounder",
      "battingStyle": "Right-hand bat",
      "bowlingStyle": "Right-arm medium",
      "emailNotificationsEnabled": true
    }
  }
  ```

### `PATCH /api/v1/settings/profile`
- **Role:** Authenticated User
- **Request:**
  ```json
  {
    "name"?: "Nikhil Harmalkar",
    "image"?: "https://res.cloudinary.com/..." | null,
    "playingRole"?: "batsman" | "bowler" | "all_rounder" | "wicketkeeper" | null,
    "battingStyle"?: "Right-hand bat" | null,
    "bowlingStyle"?: "Right-arm medium" | null,
    "emailNotificationsEnabled"?: true
  }
  ```
- **Behavior:** Updates `users` and transactionally syncs `displayName` (from `name`), `playingRole`, `battingStyle`, and `bowlingStyle` across all `player_profiles` rows owned by `userId`.
- **Response (`200`):** Returns the updated profile DTO.

### Security: Change Password (Better Auth)
- Handled via Better Auth client `authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions })` (`/api/auth/change-password`), returning standard Better Auth validation errors if `currentPassword` is incorrect.
