import { describe, expect, it, vi } from 'vitest';
import { matches } from '../src/db/schema/matches';
import { AppError } from '../src/lib/http/envelope';
import { assertCanDeleteMatch } from '../src/lib/services/match.service';
import { assertCanKickMember } from '../src/lib/services/team.service';

const mockSelectLimit = vi.fn();
const mockUpdateSet = vi.fn();
const mockTxDeleteWhere = vi.fn();
const mockTxUpdateSet = vi.fn();

vi.mock('@/db', () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: mockSelectLimit,
        }),
      }),
    }),
    update: () => ({
      set: (payload: unknown) => {
        mockUpdateSet(payload);
        return {
          where: vi.fn().mockResolvedValue([]),
        };
      },
    }),
    transaction: async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        delete: () => ({
          where: mockTxDeleteWhere,
        }),
        update: () => ({
          set: (payload: unknown) => {
            mockTxUpdateSet(payload);
            return {
              where: vi.fn().mockResolvedValue([]),
            };
          },
        }),
      }),
  },
}));

describe('Coach roster kick & match soft-delete guards', () => {
  it('blocks self-kick with 409 CONFLICT and allows kicking other users', () => {
    expect(() => assertCanKickMember('user-1', 'user-1')).toThrow(AppError);
    try {
      assertCanKickMember('user-1', 'user-1');
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).status).toBe(409);
      expect((error as AppError).code).toBe('CONFLICT');
    }

    expect(() => assertCanKickMember('user-2', 'user-1')).not.toThrow();
  });

  it('blocks deleting live matches with 422 CONFLICT and allows non-live statuses', () => {
    expect(() => assertCanDeleteMatch('live')).toThrow(AppError);
    try {
      assertCanDeleteMatch('live');
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).status).toBe(422);
      expect((error as AppError).code).toBe('CONFLICT');
    }

    expect(() => assertCanDeleteMatch('scheduled')).not.toThrow();
    expect(() => assertCanDeleteMatch('completed')).not.toThrow();
    expect(() => assertCanDeleteMatch('abandoned')).not.toThrow();
  });

  it('defines nullable deletedAt column on matches table', () => {
    expect(matches.deletedAt.notNull).toBe(false);
  });
});

describe('Admin control service transactions', () => {
  it('kickTeamMember deletes membership and marks player_profiles inactive', async () => {
    mockSelectLimit.mockReset();
    mockTxDeleteWhere.mockReset();
    mockTxUpdateSet.mockReset();

    // 1. requireTeamRole -> coach
    mockSelectLimit.mockResolvedValueOnce([{ role: 'coach' }]);
    // 2. target member lookup
    mockSelectLimit.mockResolvedValueOnce([{ memberId: 'mem-2', userId: 'user-2' }]);

    const { kickTeamMember } = await import('../src/lib/services/team.service');
    const result = await kickTeamMember('team-1', 'mem-2', 'user-1');

    expect(result).toEqual({ memberId: 'mem-2', userId: 'user-2', removed: true });
    expect(mockTxDeleteWhere).toHaveBeenCalledTimes(1);
    expect(mockTxUpdateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        isActive: false,
      }),
    );
  });

  it('softDeleteMatch sets deletedAt on completed match and rejects live match', async () => {
    mockSelectLimit.mockReset();
    mockUpdateSet.mockReset();

    // 1. match lookup (completed)
    mockSelectLimit.mockResolvedValueOnce([
      { id: 'match-1', teamId: 'team-1', status: 'completed', deletedAt: null },
    ]);
    // 2. requireTeamRole -> coach
    mockSelectLimit.mockResolvedValueOnce([{ role: 'coach' }]);

    const { softDeleteMatch } = await import('../src/lib/services/match.service');
    const deleted = await softDeleteMatch('match-1', 'user-1');

    expect(deleted.id).toBe('match-1');
    expect(typeof deleted.deletedAt).toBe('string');
    expect(mockUpdateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        deletedAt: expect.any(Date),
      }),
    );

    // Now test live match rejection
    mockSelectLimit.mockReset();
    mockUpdateSet.mockReset();
    mockSelectLimit.mockResolvedValueOnce([
      { id: 'match-2', teamId: 'team-1', status: 'live', deletedAt: null },
    ]);
    mockSelectLimit.mockResolvedValueOnce([{ role: 'coach' }]);

    await expect(softDeleteMatch('match-2', 'user-1')).rejects.toThrow(AppError);
    expect(mockUpdateSet).not.toHaveBeenCalled();
  });
});
