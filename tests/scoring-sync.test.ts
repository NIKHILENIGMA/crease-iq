import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeNextBallPosition,
  formatOvers,
  shouldAutoRotateStrike,
} from '../src/hooks/use-scorer';
import { AppError } from '../src/lib/http/envelope';
import {
  deliveryInputSchema,
  isCountedWicket,
  isLegalDelivery,
} from '../src/lib/validators/scoring';

const STRIKER = '11111111-1111-4111-8111-111111111111';
const NON_STRIKER = '22222222-2222-4222-8222-222222222222';
const BOWLER = '33333333-3333-4333-8333-333333333333';
const FIELDER = '44444444-4444-4444-8444-444444444444';
const EVENT_1 = '55555555-5555-4555-8555-555555555555';
const MATCH_ID = '66666666-6666-4666-8666-666666666666';
const INNINGS_ID = '77777777-7777-4777-8777-777777777777';
const TEAM_ID = 'team-1';
const USER_ID = 'user-1';

const { requireTeamRoleMock, mockState } = vi.hoisted(() => ({
  requireTeamRoleMock: vi.fn(),
  mockState: {
    matchRow: {
      id: '66666666-6666-4666-8666-666666666666',
      teamId: 'team-1',
      title: 'T20 Practice',
      matchType: 'external',
      opponentName: 'Rivals',
      oversLimit: 2,
      status: 'live',
    },
    inningsRow: {
      id: '77777777-7777-4777-8777-777777777777',
      matchId: '66666666-6666-4666-8666-666666666666',
      inningsNumber: 1,
      battingSide: 'home',
      bowlingSide: 'away',
      totalRuns: 0,
      totalWickets: 0,
      legalBalls: 0,
      isCompleted: false,
    },
    insertedIds: [] as Array<{ clientEventId: string }>,
    activeDeliveries: [] as Array<{
      runsBatter: number;
      runsExtras: number;
      isLegalDelivery: boolean;
      wicketType: 'none' | 'caught' | 'retired_hurt';
    }>,
  },
}));

vi.mock('../src/lib/services/team.service', () => ({
  requireTeamRole: requireTeamRoleMock,
}));

vi.mock('../src/db', () => {
  const makeSelectChain = (result: unknown) => {
    const chain = {
      from: () => chain,
      where: () => {
        const p = Promise.resolve(result) as Promise<unknown> & {
          limit: () => Promise<unknown>;
          orderBy: () => { limit: () => Promise<unknown> };
        };
        p.limit = () => Promise.resolve(result);
        p.orderBy = () => ({ limit: () => Promise.resolve(result) });
        return p;
      },
    };
    return chain;
  };

  let selectCall = 0;
  const tx = {
    insert: () => ({
      values: () => ({
        onConflictDoNothing: () => ({
          returning: () => Promise.resolve(mockState.insertedIds),
        }),
      }),
    }),
    select: () => makeSelectChain(mockState.activeDeliveries),
    update: () => ({
      set: () => ({
        where: () => Promise.resolve([]),
      }),
    }),
  };

  return {
    db: {
      select: () => {
        selectCall += 1;
        if (selectCall % 4 === 1) return makeSelectChain([mockState.matchRow]);
        if (selectCall % 4 === 2) return makeSelectChain([mockState.inningsRow]);
        if (selectCall % 4 === 3) {
          return makeSelectChain([{ id: STRIKER }, { id: NON_STRIKER }, { id: BOWLER }]);
        }
        return makeSelectChain([{ id: STRIKER }, { id: NON_STRIKER }, { id: FIELDER }]);
      },
      transaction: async (fn: (t: typeof tx) => Promise<unknown>) => fn(tx),
    },
  };
});

import {
  computeInningsTotals,
  syncDeliveries,
  updateLastDelivery,
} from '../src/lib/services/scoring.service';

describe('Cricket delivery validation & scoring rules', () => {
  it('distinguishes legal deliveries and counted wickets (excluding retired_hurt)', () => {
    expect(isLegalDelivery('none')).toBe(true);
    expect(isLegalDelivery('bye')).toBe(true);
    expect(isLegalDelivery('leg_bye')).toBe(true);
    expect(isLegalDelivery('wide')).toBe(false);
    expect(isLegalDelivery('no_ball')).toBe(false);

    expect(isCountedWicket('none')).toBe(false);
    expect(isCountedWicket('retired_hurt')).toBe(false);
    expect(isCountedWicket('caught')).toBe(true);
    expect(isCountedWicket('run_out')).toBe(true);
  });

  it('validates no-ball with batter runs, wide extras, and wicket fielder rules', () => {
    const noBallWithFour = deliveryInputSchema.safeParse({
      clientEventId: EVENT_1,
      sequenceNumber: 1,
      overNumber: 1,
      ballInOver: 1,
      strikerSquadId: STRIKER,
      nonStrikerSquadId: NON_STRIKER,
      bowlerSquadId: BOWLER,
      runsBatter: 4,
      runsExtras: 1,
      extraType: 'no_ball',
      wicketType: 'none',
      dismissedSquadId: null,
      fielderSquadId: null,
    });
    expect(noBallWithFour.success).toBe(true);

    const invalidWideWithBatterRuns = deliveryInputSchema.safeParse({
      clientEventId: EVENT_1,
      sequenceNumber: 1,
      overNumber: 1,
      ballInOver: 1,
      strikerSquadId: STRIKER,
      nonStrikerSquadId: NON_STRIKER,
      bowlerSquadId: BOWLER,
      runsBatter: 1,
      runsExtras: 1,
      extraType: 'wide',
      wicketType: 'none',
      dismissedSquadId: null,
      fielderSquadId: null,
    });
    expect(invalidWideWithBatterRuns.success).toBe(false);

    const invalidBowledWithFielder = deliveryInputSchema.safeParse({
      clientEventId: EVENT_1,
      sequenceNumber: 1,
      overNumber: 1,
      ballInOver: 1,
      strikerSquadId: STRIKER,
      nonStrikerSquadId: NON_STRIKER,
      bowlerSquadId: BOWLER,
      runsBatter: 0,
      runsExtras: 0,
      extraType: 'none',
      wicketType: 'bowled',
      dismissedSquadId: STRIKER,
      fielderSquadId: FIELDER,
    });
    expect(invalidBowledWithFielder.success).toBe(false);
  });

  it('computes innings totals, excludes soft-deleted balls & retired_hurt, and auto-completes', () => {
    const totals = computeInningsTotals(
      [
        { runsBatter: 4, runsExtras: 0, isLegalDelivery: true, wicketType: 'none' },
        { runsBatter: 0, runsExtras: 1, isLegalDelivery: false, wicketType: 'none' },
        { runsBatter: 0, runsExtras: 0, isLegalDelivery: true, wicketType: 'retired_hurt' },
        {
          runsBatter: 6,
          runsExtras: 0,
          isLegalDelivery: true,
          wicketType: 'none',
          isDeleted: true,
        },
        { runsBatter: 0, runsExtras: 0, isLegalDelivery: true, wicketType: 'caught' },
      ],
      1,
      3,
    );

    expect(totals).toEqual({
      totalRuns: 5,
      totalWickets: 1,
      legalBalls: 3,
      isCompleted: false,
    });

    const completedByOvers = computeInningsTotals(
      Array.from({ length: 6 }, () => ({
        runsBatter: 1,
        runsExtras: 0,
        isLegalDelivery: true,
        wicketType: 'none' as const,
      })),
      1,
      11,
    );
    expect(completedByOvers.isCompleted).toBe(true);
    expect(completedByOvers.legalBalls).toBe(6);

    const completedByChase = computeInningsTotals(
      [{ runsBatter: 6, runsExtras: 0, isLegalDelivery: true, wicketType: 'none' }],
      20,
      11,
      5,
    );
    expect(completedByChase.isCompleted).toBe(true);
  });

  it('computes next ball position, overs formatting, and strike rotation', () => {
    expect(formatOvers(7)).toBe('1.1');
    expect(
      computeNextBallPosition([
        { sequenceNumber: 1, isLegalDelivery: true },
        { sequenceNumber: 2, isLegalDelivery: false },
      ]),
    ).toEqual({ sequenceNumber: 3, overNumber: 1, ballInOver: 2 });

    expect(shouldAutoRotateStrike(1, true, 1)).toBe(true);
    expect(shouldAutoRotateStrike(2, true, 1)).toBe(false);
    expect(shouldAutoRotateStrike(0, true, 6)).toBe(true);
    expect(shouldAutoRotateStrike(1, true, 6)).toBe(false);
  });
});

describe('Idempotent sync & Coach-only last-delivery RBAC', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns empty syncedIds when duplicate clientEventId is ignored by ON CONFLICT DO NOTHING', async () => {
    requireTeamRoleMock.mockResolvedValue('scorer');
    mockState.insertedIds = [];
    mockState.activeDeliveries = [
      { runsBatter: 4, runsExtras: 0, isLegalDelivery: true, wicketType: 'none' },
    ];

    const result = await syncDeliveries(MATCH_ID, INNINGS_ID, USER_ID, {
      deliveries: [
        {
          clientEventId: EVENT_1,
          sequenceNumber: 1,
          overNumber: 1,
          ballInOver: 1,
          strikerSquadId: STRIKER,
          nonStrikerSquadId: NON_STRIKER,
          bowlerSquadId: BOWLER,
          runsBatter: 4,
          runsExtras: 0,
          extraType: 'none',
          wicketType: 'none',
          dismissedSquadId: null,
          fielderSquadId: null,
        },
      ],
    });

    expect(requireTeamRoleMock).toHaveBeenCalledWith(TEAM_ID, USER_ID, ['coach', 'scorer']);
    expect(result.syncedIds).toEqual([]);
    expect(result.inningsTotals.totalRuns).toBe(4);
  });

  it('forbids scorer from editing the last delivery (coach-only)', async () => {
    requireTeamRoleMock.mockRejectedValue(
      new AppError('FORBIDDEN', 'Insufficient permissions', 403),
    );

    await expect(
      updateLastDelivery(MATCH_ID, INNINGS_ID, USER_ID, {
        strikerSquadId: STRIKER,
        nonStrikerSquadId: NON_STRIKER,
        bowlerSquadId: BOWLER,
        runsBatter: 2,
        runsExtras: 0,
        extraType: 'none',
        wicketType: 'none',
        dismissedSquadId: null,
        fielderSquadId: null,
      }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 });

    expect(requireTeamRoleMock).toHaveBeenCalledWith(TEAM_ID, USER_ID, ['coach']);
  });
});
