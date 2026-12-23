import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../src/lib/http/envelope';
import {
  type AnalyticsDeliveryRecord,
  type AnalyticsInningsRecord,
  type AnalyticsMatchRecord,
  type AnalyticsPhaseRecord,
  type AnalyticsSquadRecord,
  computeAnalyticsOverviewFromData,
  computePlayerForm,
  computeRunRateWorm,
} from '../src/lib/services/analytics.service';

const { requireSessionUserMock, getAnalyticsOverviewMock, getAnalyticsTrendsMock } = vi.hoisted(
  () => ({
    requireSessionUserMock: vi.fn(),
    getAnalyticsOverviewMock: vi.fn(),
    getAnalyticsTrendsMock: vi.fn(),
  }),
);

vi.mock('@/lib/auth', () => ({
  requireSessionUser: requireSessionUserMock,
}));

vi.mock('@/lib/services/analytics.service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/services/analytics.service')>();
  return {
    ...actual,
    getAnalyticsOverview: getAnalyticsOverviewMock,
    getAnalyticsTrends: getAnalyticsTrendsMock,
  };
});

import { GET as getOverviewRoute } from '../src/app/api/v1/teams/[teamId]/analytics/overview/route';
import { GET as getTrendsRoute } from '../src/app/api/v1/teams/[teamId]/analytics/trends/route';

const TEAM_ID = '11111111-1111-4111-8111-111111111111';
const MATCH_1 = '22222222-2222-4222-8222-222222222222';
const MATCH_2 = '33333333-3333-4333-8333-333333333333';
const PLAYER_1 = '44444444-4444-4444-8444-444444444444';
const PLAYER_2 = '55555555-5555-4555-8555-555555555555';

const MATCHES: AnalyticsMatchRecord[] = [
  {
    id: MATCH_2,
    title: 'Match 2 (5 ov)',
    matchType: 'external',
    opponentName: 'Lions',
    oversLimit: 5,
    status: 'completed',
    matchDate: '2026-12-20',
  },
  {
    id: MATCH_1,
    title: 'Match 1 (20 ov)',
    matchType: 'external',
    opponentName: 'Tigers',
    oversLimit: 20,
    status: 'completed',
    matchDate: '2026-12-15',
  },
];

const PHASES: AnalyticsPhaseRecord[] = [
  { matchId: MATCH_1, name: 'Powerplay', startOver: 1, endOver: 6, sortOrder: 1 },
  { matchId: MATCH_1, name: 'Death', startOver: 16, endOver: 20, sortOrder: 2 },
  { matchId: MATCH_2, name: 'powerplay', startOver: 1, endOver: 2, sortOrder: 1 },
];

const SQUADS: AnalyticsSquadRecord[] = [
  { id: 'sq-p1-m1', matchId: MATCH_1, playerProfileId: PLAYER_1 },
  { id: 'sq-p2-m1', matchId: MATCH_1, playerProfileId: PLAYER_2 },
  { id: 'sq-opp-m1', matchId: MATCH_1, playerProfileId: null },
  { id: 'sq-p1-m2', matchId: MATCH_2, playerProfileId: PLAYER_1 },
  { id: 'sq-opp-m2', matchId: MATCH_2, playerProfileId: null },
];

const INNINGS: AnalyticsInningsRecord[] = [
  { id: 'inn1-m1', matchId: MATCH_1, inningsNumber: 1 },
  { id: 'inn2-m1', matchId: MATCH_1, inningsNumber: 2 },
  { id: 'inn1-m2', matchId: MATCH_2, inningsNumber: 1 },
];

const DELIVERIES: AnalyticsDeliveryRecord[] = [
  // Match 1 Innings 1 (Over 1 = Powerplay): Player 1 hits 4 and 0, then Player 2 hits 6
  {
    inningsId: 'inn1-m1',
    overNumber: 1,
    strikerSquadId: 'sq-p1-m1',
    nonStrikerSquadId: 'sq-p2-m1',
    bowlerSquadId: 'sq-opp-m1',
    runsBatter: 4,
    runsExtras: 0,
    extraType: 'none',
    wicketType: 'none',
    dismissedSquadId: null,
    fielderSquadId: null,
    isLegalDelivery: true,
  },
  {
    inningsId: 'inn1-m1',
    overNumber: 1,
    strikerSquadId: 'sq-p1-m1',
    nonStrikerSquadId: 'sq-p2-m1',
    bowlerSquadId: 'sq-opp-m1',
    runsBatter: 0,
    runsExtras: 0,
    extraType: 'none',
    wicketType: 'none',
    dismissedSquadId: null,
    fielderSquadId: null,
    isLegalDelivery: true,
  },
  {
    inningsId: 'inn1-m1',
    overNumber: 1,
    strikerSquadId: 'sq-p2-m1',
    nonStrikerSquadId: 'sq-p1-m1',
    bowlerSquadId: 'sq-opp-m1',
    runsBatter: 6,
    runsExtras: 0,
    extraType: 'none',
    wicketType: 'none',
    dismissedSquadId: null,
    fielderSquadId: null,
    isLegalDelivery: true,
  },
  // Match 1 Innings 2 (Over 1 = Powerplay): Player 1 bowls 1 wide + 1 caught wicket (Player 2 catches)
  {
    inningsId: 'inn2-m1',
    overNumber: 1,
    strikerSquadId: 'sq-opp-m1',
    nonStrikerSquadId: 'sq-opp-m1',
    bowlerSquadId: 'sq-p1-m1',
    runsBatter: 0,
    runsExtras: 1,
    extraType: 'wide',
    wicketType: 'none',
    dismissedSquadId: null,
    fielderSquadId: null,
    isLegalDelivery: false,
  },
  {
    inningsId: 'inn2-m1',
    overNumber: 1,
    strikerSquadId: 'sq-opp-m1',
    nonStrikerSquadId: 'sq-opp-m1',
    bowlerSquadId: 'sq-p1-m1',
    runsBatter: 0,
    runsExtras: 0,
    extraType: 'none',
    wicketType: 'caught',
    dismissedSquadId: 'sq-opp-m1',
    fielderSquadId: 'sq-p2-m1',
    isLegalDelivery: true,
  },
  // Match 2 Innings 1 (Over 1 = powerplay): Player 1 hits 6, then bowled
  {
    inningsId: 'inn1-m2',
    overNumber: 1,
    strikerSquadId: 'sq-p1-m2',
    nonStrikerSquadId: 'sq-opp-m2',
    bowlerSquadId: 'sq-opp-m2',
    runsBatter: 6,
    runsExtras: 0,
    extraType: 'none',
    wicketType: 'bowled',
    dismissedSquadId: 'sq-p1-m2',
    fielderSquadId: null,
    isLegalDelivery: true,
  },
];

describe('FEAT-05 Cricket Analytics & Role Privacy', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('aggregates batting, bowling, fielding, and normalized custom phases across different overs limits', () => {
    const overview = computeAnalyticsOverviewFromData({
      matchList: MATCHES,
      phaseList: PHASES,
      squadList: SQUADS,
      inningsList: INNINGS,
      deliveryList: DELIVERIES,
      effectivePlayerProfileId: null, // Team-wide Coach view
    });

    expect(overview.matchCount).toBe(2);
    // Player 1 (4+0+6=10) + Player 2 (6) = 16 runs across 4 balls
    expect(overview.batting.runs).toBe(16);
    expect(overview.batting.innings).toBe(3);
    expect(overview.batting.notOuts).toBe(2);
    expect(overview.batting.fours).toBe(1);
    expect(overview.batting.sixes).toBe(2);
    expect(overview.batting.boundaryPct).toBe(100);
    expect(overview.batting.dotBallPct).toBe(25);
    expect(overview.batting.dismissals.bowled).toBe(1);

    // Normalized "Powerplay" + "powerplay" merge into 1 bucket
    expect(overview.batting.byPhase).toHaveLength(1);
    expect(overview.batting.byPhase[0]).toMatchObject({
      phaseName: 'Powerplay',
      runs: 16,
      balls: 4,
      strikeRate: 400,
    });

    expect(overview.bowling.wickets).toBe(1);
    expect(overview.bowling.extras).toEqual({ wides: 1, noBalls: 0 });
    expect(overview.fielding).toEqual({ catches: 1, runOuts: 0, stumpings: 0 });
  });

  it('isolates individual stats when filtered to a specific playerProfileId (Player/Scorer privacy)', () => {
    const player1Only = computeAnalyticsOverviewFromData({
      matchList: MATCHES,
      phaseList: PHASES,
      squadList: SQUADS,
      inningsList: INNINGS,
      deliveryList: DELIVERIES,
      effectivePlayerProfileId: PLAYER_1,
    });

    // Player 1 scored 4 + 0 + 6 = 10 runs (excludes Player 2's 6 and Player 2's catch)
    expect(player1Only.batting.runs).toBe(10);
    expect(player1Only.batting.innings).toBe(2);
    expect(player1Only.bowling.wickets).toBe(1);
    expect(player1Only.fielding.catches).toBe(0);
  });

  it('computes over-by-over runRateWorm and chronological lastN playerForm', () => {
    const worm = computeRunRateWorm(
      INNINGS.filter((i) => i.matchId === MATCH_1),
      DELIVERIES,
    );
    expect(worm).toHaveLength(1);
    expect(worm[0]).toEqual({
      overNumber: 1,
      innings1Score: 10, // 4 + 0 + 6 in 3 legal balls => RR 20.00
      innings2Score: 1, // 1 wide in 1 legal ball => RR 6.00
      innings1RunRate: 20,
      innings2RunRate: 6,
    });

    const form = computePlayerForm({
      orderedMatches: MATCHES,
      squadList: SQUADS,
      inningsList: INNINGS,
      deliveryList: DELIVERIES,
      effectivePlayerProfileId: PLAYER_1,
      lastN: 5,
    });
    expect(form).toHaveLength(2);
    // Chronological order: Match 1 (2026-12-15) then Match 2 (2026-12-20)
    expect(form[0]).toMatchObject({
      matchId: MATCH_1,
      runsScored: 4,
      ballsFaced: 2,
      wicketsTaken: 1,
    });
    expect(form[1]).toMatchObject({
      matchId: MATCH_2,
      runsScored: 6,
      ballsFaced: 1,
      wicketsTaken: 0,
    });
  });

  it('enforces auth, query validation, and private no-store headers on analytics routes', async () => {
    requireSessionUserMock.mockRejectedValueOnce(
      new AppError('UNAUTHORIZED', 'Authentication required', 401),
    );
    const unauthRes = await getOverviewRoute(
      new Request(`http://localhost/api/v1/teams/${TEAM_ID}/analytics/overview`),
      { params: Promise.resolve({ teamId: TEAM_ID }) },
    );
    expect(unauthRes.status).toBe(401);

    requireSessionUserMock.mockResolvedValue({ id: 'user-1' });
    const badDateRes = await getOverviewRoute(
      new Request(`http://localhost/api/v1/teams/${TEAM_ID}/analytics/overview?from=bad-date`),
      { params: Promise.resolve({ teamId: TEAM_ID }) },
    );
    expect(badDateRes.status).toBe(400);

    getAnalyticsOverviewMock.mockResolvedValueOnce({ matchCount: 2 });
    const okOverviewRes = await getOverviewRoute(
      new Request(`http://localhost/api/v1/teams/${TEAM_ID}/analytics/overview`),
      { params: Promise.resolve({ teamId: TEAM_ID }) },
    );
    expect(okOverviewRes.status).toBe(200);
    expect(okOverviewRes.headers.get('Cache-Control')).toBe('private, no-store');

    getAnalyticsTrendsMock.mockResolvedValueOnce({ runRateWorm: [], playerForm: [] });
    const okTrendsRes = await getTrendsRoute(
      new Request(`http://localhost/api/v1/teams/${TEAM_ID}/analytics/trends?lastN=5`),
      { params: Promise.resolve({ teamId: TEAM_ID }) },
    );
    expect(okTrendsRes.status).toBe(200);
    expect(okTrendsRes.headers.get('Cache-Control')).toBe('private, no-store');
  });
});
