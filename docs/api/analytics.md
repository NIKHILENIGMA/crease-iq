# API Domain Spec: Cricket Analytics & Trends (`FEAT-05`)

- **Index:** [`docs/api/README.md`](./README.md)

## Endpoints

### `GET /api/v1/teams/:teamId/analytics/overview`
- **Role:** `coach`, `player`
- **Query Params:** `?playerId=uuid&matchId=uuid&from=YYYY-MM-DD&to=YYYY-MM-DD`
- **Privacy Rule:** If `caller.role === 'player'`, `playerId` query param is ignored/overridden with `caller.playerProfileId`, and response contains only the caller's individual metrics.
- **Response (`200`):**
  - `batting`: `{ runs, innings, notOuts, average, strikeRate, boundaryPct, dotBallPct, dismissals: { caught, bowled, lbw, runOut, stumped, hitWicket }, byPhase: [{ phaseName, runs, balls, strikeRate }] }`
  - `bowling`: `{ overs, wickets, runsConceded, economy, dotBallPct, extras: { wides, noBalls }, byPhase: [{ phaseName, overs, runs, wickets, economy }] }`
  - `fielding`: `{ catches, runOuts }`

### `GET /api/v1/teams/:teamId/analytics/trends`
- **Role:** `coach`, `player`
- **Query Params:** `?matchId=uuid&lastN=5&playerId=uuid`
- **Privacy Rule:** `player` receives only their own `playerForm` series plus team-level `runRateWorm` for `matchId`.
- **Response (`200`):**
  - `runRateWorm`: `[{ overNumber, innings1RunRate, innings2RunRate, innings1Score, innings2Score }]`
  - `playerForm`: `[{ matchId, matchDate, opponent, runsScored, ballsFaced, wicketsTaken, economy }]`
