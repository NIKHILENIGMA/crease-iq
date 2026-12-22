import { describe, expect, it } from 'vitest';
import { AppError } from '../src/lib/http/envelope';
import { assertValidMatchStatusTransition } from '../src/lib/services/match.service';
import {
  createMatchSchema,
  resolveMatchPhases,
  validateContiguousPhases,
} from '../src/lib/validators/matches';

const P1 = '11111111-1111-4111-8111-111111111111';
const P2 = '22222222-2222-4222-8222-222222222222';
const P3 = '33333333-3333-4333-8333-333333333333';
const P4 = '44444444-4444-4444-8444-444444444444';

describe('Match phases validation & defaults', () => {
  it('defaults to a single Full Innings phase when phases are omitted', () => {
    expect(resolveMatchPhases(20)).toEqual([{ name: 'Full Innings', startOver: 1, endOver: 20 }]);
    expect(resolveMatchPhases(10, [])).toEqual([
      { name: 'Full Innings', startOver: 1, endOver: 10 },
    ]);
  });

  it('accepts contiguous phases covering 1..oversLimit', () => {
    const err = validateContiguousPhases(
      [
        { name: 'Powerplay', startOver: 1, endOver: 6 },
        { name: 'Middle', startOver: 7, endOver: 15 },
        { name: 'Death', startOver: 16, endOver: 20 },
      ],
      20,
    );
    expect(err).toBeNull();
  });

  it('rejects gaps, overlaps, and phases exceeding oversLimit', () => {
    expect(
      validateContiguousPhases(
        [
          { name: 'Powerplay', startOver: 1, endOver: 6 },
          { name: 'Death', startOver: 8, endOver: 20 },
        ],
        20,
      ),
    ).toContain('Gap');

    expect(
      validateContiguousPhases(
        [
          { name: 'Powerplay', startOver: 1, endOver: 6 },
          { name: 'Middle', startOver: 6, endOver: 20 },
        ],
        20,
      ),
    ).toContain('overlaps');

    expect(validateContiguousPhases([{ name: 'All', startOver: 1, endOver: 25 }], 20)).toContain(
      'exceed',
    );
  });
});

describe('Match creation squad & mode Zod validation', () => {
  it('accepts valid external match payload', () => {
    const res = createMatchSchema.safeParse({
      title: 'Sunday League vs Tigers',
      matchType: 'external',
      opponentName: 'City Tigers',
      oversLimit: 20,
      matchDate: '2026-12-27',
      homeSquad: [{ playerProfileId: P1 }, { playerProfileId: P2 }],
      awaySquad: [{ placeholderName: 'Tiger 1' }, { placeholderName: 'Tiger 2' }],
    });
    expect(res.success).toBe(true);
  });

  it('rejects external match with fewer than 2 home players or missing opponentName', () => {
    const res = createMatchSchema.safeParse({
      title: 'Short Squad',
      matchType: 'external',
      oversLimit: 10,
      matchDate: '2026-12-27',
      homeSquad: [{ playerProfileId: P1 }],
      awaySquad: [{ placeholderName: 'Opp 1' }, { placeholderName: 'Opp 2' }],
    });
    expect(res.success).toBe(false);
  });

  it('enforces disjoint squadA and squadB in intra_squad mode', () => {
    const overlapping = createMatchSchema.safeParse({
      title: 'Practice Match',
      matchType: 'intra_squad',
      oversLimit: 15,
      matchDate: '2026-12-27',
      squadA: [{ playerProfileId: P1 }, { playerProfileId: P2 }],
      squadB: [{ playerProfileId: P2 }, { playerProfileId: P3 }],
    });
    expect(overlapping.success).toBe(false);

    const valid = createMatchSchema.safeParse({
      title: 'Practice Match',
      matchType: 'intra_squad',
      oversLimit: 15,
      matchDate: '2026-12-27',
      squadA: [{ playerProfileId: P1 }, { playerProfileId: P2 }],
      squadB: [{ playerProfileId: P3 }, { playerProfileId: P4 }],
    });
    expect(valid.success).toBe(true);
  });
});

describe('Match status transition guards', () => {
  it('allows valid forward transitions', () => {
    expect(() => assertValidMatchStatusTransition('scheduled', 'live')).not.toThrow();
    expect(() => assertValidMatchStatusTransition('scheduled', 'abandoned')).not.toThrow();
    expect(() => assertValidMatchStatusTransition('live', 'completed')).not.toThrow();
    expect(() => assertValidMatchStatusTransition('live', 'abandoned')).not.toThrow();
  });

  it('rejects invalid or terminal status transitions with 422 CONFLICT', () => {
    for (const current of ['completed', 'abandoned'] as const) {
      try {
        assertValidMatchStatusTransition(current, 'live');
        expect.unreachable('Expected AppError');
      } catch (err) {
        expect(err).toBeInstanceOf(AppError);
        expect((err as AppError).status).toBe(422);
        expect((err as AppError).code).toBe('CONFLICT');
      }
    }

    expect(() => assertValidMatchStatusTransition('live', 'live')).toThrow(AppError);
  });
});
