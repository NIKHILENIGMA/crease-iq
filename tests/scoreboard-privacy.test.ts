import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../src/lib/http/envelope';
import {
  aggregateInningsScorecard,
  computeMatchResultSummary,
  formatOvers,
} from '../src/lib/services/scoreboard.service';

const { requireSessionUserMock, getLiveScoreboardMock, getMatchScorecardMock } = vi.hoisted(() => ({
  requireSessionUserMock: vi.fn(),
  getLiveScoreboardMock: vi.fn(),
  getMatchScorecardMock: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  requireSessionUser: requireSessionUserMock,
}));

vi.mock('@/lib/services/scoreboard.service', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/lib/services/scoreboard.service')>();
  return {
    ...actual,
    getLiveScoreboard: getLiveScoreboardMock,
    getMatchScorecard: getMatchScorecardMock,
  };
});

import { GET as getLiveRoute } from '../src/app/api/v1/matches/[matchId]/live/route';
import { GET as getScorecardRoute } from '../src/app/api/v1/matches/[matchId]/scorecard/route';

const MATCH_ID = '11111111-1111-4111-8111-111111111111';
const INNINGS_ID = '22222222-2222-4222-8222-222222222222';
const PLAYER_1_PROFILE = '33333333-3333-4333-8333-333333333333';
const PLAYER_2_PROFILE = '44444444-4444-4444-8444-444444444444';
const SQUAD_BATTER_1 = '55555555-5555-4555-8555-555555555555';
const SQUAD_BATTER_2 = '66666666-6666-4666-8666-666666666666';
const SQUAD_OPPONENT_BOWLER = '77777777-7777-4777-8777-777777777777';
const SQUAD_OPPONENT_FIELDER = '88888888-8888-4888-8888-888888888888';

function buildSquadMap() {
  return new Map([
    [
      SQUAD_BATTER_1,
      {
        id: SQUAD_BATTER_1,
        side: 'home' as const,
        playerProfileId: PLAYER_1_PROFILE,
        displayName: 'Aarav',
      },
    ],
    [
      SQUAD_BATTER_2,
      {
        id: SQUAD_BATTER_2,
        side: 'home' as const,
        playerProfileId: PLAYER_2_PROFILE,
        displayName: 'Vikram',
      },
    ],
    [
      SQUAD_OPPONENT_BOWLER,
      {
        id: SQUAD_OPPONENT_BOWLER,
        side: 'away' as const,
        playerProfileId: null,
        displayName: 'Tigers Bowler 1',
      },
    ],
    [
      SQUAD_OPPONENT_FIELDER,
      {
        id: SQUAD_OPPONENT_FIELDER,
        side: 'away' as const,
        playerProfileId: null,
        displayName: 'Tigers Fielder 1',
      },
    ],
  ]);
}

const SAMPLE_DELIVERIES = [
  // Over 1: 4 runs, 1 wide, 1 bye, 1 caught wicket, 3 dots => 6 legal balls
  {
    id: 'd1',
    inningsId: INNINGS_ID,
    sequenceNumber: 1,
    overNumber: 1,
    ballInOver: 1,
    strikerSquadId: SQUAD_BATTER_1,
    nonStrikerSquadId: SQUAD_BATTER_2,
    bowlerSquadId: SQUAD_OPPONENT_BOWLER,
    runsBatter: 4,
    runsExtras: 0,
    extraType: 'none' as const,
    wicketType: 'none' as const,
    dismissedSquadId: null,
    fielderSquadId: null,
    isLegalDelivery: true,
  },
  {
    id: 'd2',
    inningsId: INNINGS_ID,
    sequenceNumber: 2,
    overNumber: 1,
    ballInOver: 1,
    strikerSquadId: SQUAD_BATTER_1,
    nonStrikerSquadId: SQUAD_BATTER_2,
    bowlerSquadId: SQUAD_OPPONENT_BOWLER,
    runsBatter: 0,
    runsExtras: 1,
    extraType: 'wide' as const,
    wicketType: 'none' as const,
    dismissedSquadId: null,
    fielderSquadId: null,
    isLegalDelivery: false,
  },
  {
    id: 'd3',
    inningsId: INNINGS_ID,
    sequenceNumber: 3,
    overNumber: 1,
    ballInOver: 2,
    strikerSquadId: SQUAD_BATTER_1,
    nonStrikerSquadId: SQUAD_BATTER_2,
    bowlerSquadId: SQUAD_OPPONENT_BOWLER,
    runsBatter: 0,
    runsExtras: 1,
    extraType: 'bye' as const,
    wicketType: 'none' as const,
    dismissedSquadId: null,
    fielderSquadId: null,
    isLegalDelivery: true,
  },
  {
    id: 'd4',
    inningsId: INNINGS_ID,
    sequenceNumber: 4,
    overNumber: 1,
    ballInOver: 3,
    strikerSquadId: SQUAD_BATTER_2,
    nonStrikerSquadId: SQUAD_BATTER_1,
    bowlerSquadId: SQUAD_OPPONENT_BOWLER,
    runsBatter: 0,
    runsExtras: 0,
    extraType: 'none' as const,
    wicketType: 'caught' as const,
    dismissedSquadId: SQUAD_BATTER_2,
    fielderSquadId: SQUAD_OPPONENT_FIELDER,
    isLegalDelivery: true,
  },
  {
    id: 'd5',
    inningsId: INNINGS_ID,
    sequenceNumber: 5,
    overNumber: 1,
    ballInOver: 4,
    strikerSquadId: SQUAD_BATTER_1,
    nonStrikerSquadId: SQUAD_BATTER_2,
    bowlerSquadId: SQUAD_OPPONENT_BOWLER,
    runsBatter: 0,
    runsExtras: 0,
    extraType: 'none' as const,
    wicketType: 'retired_hurt' as const,
    dismissedSquadId: SQUAD_BATTER_1,
    fielderSquadId: null,
    isLegalDelivery: true,
  },
];

describe('FEAT-04 Scoreboard Math & Server-Side Privacy', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('aggregates batting, bowling (excluding byes from bowler runs), fielding, and retired_hurt accurately for coach', () => {
    const result = aggregateInningsScorecard({
      inningsRow: {
        id: INNINGS_ID,
        inningsNumber: 1,
        battingSide: 'home',
        bowlingSide: 'away',
        totalRuns: 6,
        totalWickets: 1,
        legalBalls: 4,
        isCompleted: false,
      },
      inningsDeliveries: SAMPLE_DELIVERIES,
      squadMap: buildSquadMap(),
      role: 'coach',
      callerPlayerProfileId: null,
    });

    expect(result.overs).toBe('0.4');
    expect(result.extras).toEqual({ total: 2, wides: 1, noBalls: 0, byes: 1, legByes: 0 });

    expect(result.battingLines).toHaveLength(2);
    const aarav = result.battingLines.find((b) => b.squadId === SQUAD_BATTER_1);
    expect(aarav).toMatchObject({
      runs: 4,
      ballsFaced: 3, // wide does not count as ball faced
      fours: 1,
      sixes: 0,
      isOut: false,
      isRetiredHurt: true,
      dismissalText: 'retired hurt',
    });

    const vikram = result.battingLines.find((b) => b.squadId === SQUAD_BATTER_2);
    expect(vikram).toMatchObject({
      runs: 0,
      ballsFaced: 1,
      isOut: true,
      dismissalText: 'c Tigers Fielder 1 b Tigers Bowler 1',
    });

    expect(result.bowlingLines).toHaveLength(1);
    expect(result.bowlingLines[0]).toMatchObject({
      overs: '0.4',
      runsConceded: 5, // 4 batter + 1 wide; 1 bye excluded
      wickets: 1, // retired_hurt excluded
      wides: 1,
      noBalls: 0,
    });

    expect(result.fieldingLines).toHaveLength(1);
    expect(result.fieldingLines[0]).toMatchObject({
      catches: 1,
      runOuts: 0,
      stumpings: 0,
    });
  });

  it('filters scorecard lines strictly to callerPlayerProfileId for player role (hiding teammates and opponent placeholders)', () => {
    const result = aggregateInningsScorecard({
      inningsRow: {
        id: INNINGS_ID,
        inningsNumber: 1,
        battingSide: 'home',
        bowlingSide: 'away',
        totalRuns: 6,
        totalWickets: 1,
        legalBalls: 4,
        isCompleted: false,
      },
      inningsDeliveries: SAMPLE_DELIVERIES,
      squadMap: buildSquadMap(),
      role: 'player',
      callerPlayerProfileId: PLAYER_1_PROFILE,
    });

    // Team totals remain visible
    expect(result.totalRuns).toBe(6);
    expect(result.totalWickets).toBe(1);
    expect(result.overs).toBe('0.4');

    // Only Aarav's batting line is returned; Vikram & opponent placeholders are stripped
    expect(result.battingLines).toHaveLength(1);
    expect(result.battingLines[0]?.playerProfileId).toBe(PLAYER_1_PROFILE);
    expect(result.bowlingLines).toHaveLength(0);
    expect(result.fieldingLines).toHaveLength(0);
  });

  it('computes match result summaries and overs formatting', () => {
    expect(formatOvers(14)).toBe('2.2');
    const summary = computeMatchResultSummary({
      status: 'completed',
      matchType: 'external',
      opponentName: 'City Tigers',
      inningsList: [
        {
          id: 'i1',
          inningsNumber: 1,
          battingSide: 'home',
          bowlingSide: 'away',
          totalRuns: 150,
          totalWickets: 6,
          legalBalls: 120,
          isCompleted: true,
        },
        {
          id: 'i2',
          inningsNumber: 2,
          battingSide: 'away',
          bowlingSide: 'home',
          totalRuns: 151,
          totalWickets: 4,
          legalBalls: 112,
          isCompleted: true,
        },
      ],
      squadCountBySide: new Map([
        ['home', 11],
        ['away', 11],
      ]),
    });
    expect(summary).toBe('City Tigers won by 6 wickets');
  });

  it('enforces auth, UUID validation, and private no-store headers on GET /live and GET /scorecard', async () => {
    requireSessionUserMock.mockRejectedValueOnce(
      new AppError('UNAUTHORIZED', 'Authentication required', 401),
    );
    const unauthRes = await getLiveRoute(new Request('http://localhost/api/v1/matches/live'), {
      params: Promise.resolve({ matchId: MATCH_ID }),
    });
    expect(unauthRes.status).toBe(401);

    requireSessionUserMock.mockResolvedValue({ id: 'user-1' });
    const badIdRes = await getScorecardRoute(
      new Request('http://localhost/api/v1/matches/bad-id/scorecard'),
      { params: Promise.resolve({ matchId: 'not-a-uuid' }) },
    );
    expect(badIdRes.status).toBe(400);

    getLiveScoreboardMock.mockResolvedValueOnce({ match: { id: MATCH_ID, status: 'live' } });
    const okLiveRes = await getLiveRoute(new Request('http://localhost/api/v1/matches/live'), {
      params: Promise.resolve({ matchId: MATCH_ID }),
    });
    expect(okLiveRes.status).toBe(200);
    expect(okLiveRes.headers.get('Cache-Control')).toBe('private, no-store');

    getMatchScorecardMock.mockResolvedValueOnce({ match: { id: MATCH_ID, status: 'live' } });
    const okScorecardRes = await getScorecardRoute(
      new Request('http://localhost/api/v1/matches/scorecard'),
      { params: Promise.resolve({ matchId: MATCH_ID }) },
    );
    expect(okScorecardRes.status).toBe(200);
    expect(okScorecardRes.headers.get('Cache-Control')).toBe('private, no-store');
  });
});
