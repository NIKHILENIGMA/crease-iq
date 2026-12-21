# API Domain Spec: Live Ball-by-Ball Scoring & Offline Sync (`FEAT-03`)

- **Index:** [`docs/api/README.md`](./README.md)

## Endpoints

### `POST /api/v1/matches/:matchId/innings/:inningsId/deliveries/sync`
- **Role:** `coach`, `scorer`
- **Request:**
  ```json
  {
    "deliveries": [
      {
        "clientEventId": "uuid",
        "sequenceNumber": 42,
        "overNumber": 7,
        "ballInOver": 6,
        "strikerSquadId": "uuid",
        "nonStrikerSquadId": "uuid",
        "bowlerSquadId": "uuid",
        "runsBatter": 4,
        "runsExtras": 0,
        "extraType": "none",
        "wicketType": "none",
        "dismissedSquadId": null,
        "fielderSquadId": null
      }
    ]
  }
  ```
- **Idempotency:** Runs inside a DB transaction using `ON CONFLICT (client_event_id) DO NOTHING`; updates `innings` cached totals (`total_runs`, `total_wickets`, `legal_balls`) only for newly inserted deliveries.
- **Response (`200`):** `{ "data": { "syncedIds": ["uuid"], "inningsTotals": { "totalRuns": 88, "totalWickets": 2, "legalBalls": 42 } } }`

### `POST /api/v1/matches/:matchId/innings/:inningsId/undo`
- **Role:** `coach`, `scorer`
- **Behavior:** Soft-deletes (`is_deleted = true`) the highest `sequence_number` active delivery in the innings and recalculates `innings` cached totals.

### `PATCH /api/v1/matches/:matchId/innings/:inningsId/last-delivery`
- **Role:** `coach` (explicitly forbidden for `scorer`)
- **Behavior:** Updates fields on the latest active delivery (e.g., fixing fielder or runs) and recalculates `innings` cached totals.
