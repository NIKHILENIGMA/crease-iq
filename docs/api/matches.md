# API Domain Spec: Matches, Live Scoreboard & Scorecard (`FEAT-02`, `FEAT-04`)

- **Index:** [`docs/api/README.md`](./README.md)

## Endpoints

### `POST /api/v1/teams/:teamId/matches`
- **Role:** `coach`
- **Request:**
  ```json
  {
    "title": "Sunday League vs Tigers",
    "matchType": "external",
    "opponentName": "City Tigers",
    "oversLimit": 20,
    "matchDate": "2026-12-27",
    "phases": [
      { "name": "Opening", "startOver": 1, "endOver": 6 },
      { "name": "Middle", "startOver": 7, "endOver": 15 },
      { "name": "Death", "startOver": 16, "endOver": 20 }
    ],
    "homeSquad": [{ "playerProfileId": "uuid", "battingOrder": 1 }],
    "awaySquad": [{ "placeholderName": "Tigers Batter 1", "battingOrder": 1 }]
  }
  ```
- **Validation:** Phases must be contiguous (`1..oversLimit`) without overlaps.

### `PATCH /api/v1/matches/:matchId/status`
- **Role:** `coach`
- **Request:** `{ "status": "live" | "completed" | "abandoned", "firstBattingSide"?: "home" | "away" | "squad_a" | "squad_b" }`

### `DELETE /api/v1/matches/:matchId` (`FEAT-07`)
- **Role:** `coach`
- **Behavior:** Soft-deletes the match by setting `matches.deleted_at = NOW()`.
- **Guard:** Returns `422` (`CONFLICT`) if `match.status === 'live'` (must be ended or abandoned first).
- **Side Effect:** Soft-deleted matches (`deleted_at IS NOT NULL`) are excluded from `GET /teams/:teamId/matches`, `/live`, `/scorecard`, `/scorer-state`, and `/analytics/*`.
- **Response (`200`):** `{ "data": { "id": "uuid", "deletedAt": "ISO8601" } }`

### `GET /api/v1/matches/:matchId/live`
- **Role:** `coach`, `scorer`, `player`
- **Response (`200`):** `{ "data": { "status": "live", "innings": [{ "inningsNumber": 1, "totalRuns": 84, "totalWickets": 2, "overs": "10.3" }], "striker": "...", "nonStriker": "...", "bowler": "..." } }`
- **Note:** Polled every 3–5s by clients while `status === 'live'`.

### `GET /api/v1/matches/:matchId/scorecard`
- **Role:** `coach`, `scorer`, `player`
- **Privacy Rule:** If `caller.role === 'player'`, `battingLines`, `bowlingLines`, and `fieldingLines` are filtered server-side to **only** rows where `playerProfileId === caller.playerProfileId`. Team totals and innings scores remain visible.
