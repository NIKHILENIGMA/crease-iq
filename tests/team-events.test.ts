import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../src/lib/http/envelope';
import { createEventSchema, updateEventSchema } from '../src/lib/validators/events';

const mockSelectLimit = vi.fn();
const mockSelectOrderBy = vi.fn();
const mockInsertReturning = vi.fn();
const mockDeleteReturning = vi.fn();

vi.mock('@/db', () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: mockSelectLimit,
          orderBy: mockSelectOrderBy,
        }),
      }),
    }),
    insert: () => ({
      values: () => ({
        returning: mockInsertReturning,
      }),
    }),
    delete: () => ({
      where: () => ({
        returning: mockDeleteReturning,
      }),
    }),
  },
}));

describe('Team events Zod validation', () => {
  it('validates createEventSchema title, venue, and ISO datetime', () => {
    const valid = createEventSchema.safeParse({
      title: 'Sunday League Match',
      venue: 'Andheri Sports Turf',
      eventAt: '2026-12-31T08:30:00.000Z',
    });
    expect(valid.success).toBe(true);

    expect(
      createEventSchema.safeParse({
        title: 'A',
        venue: 'Turf',
        eventAt: '2026-12-31T08:30:00.000Z',
      }).success,
    ).toBe(false);

    expect(
      createEventSchema.safeParse({
        title: 'Practice',
        venue: 'Ground',
        eventAt: 'not-a-date',
      }).success,
    ).toBe(false);
  });

  it('rejects empty updateEventSchema payloads', () => {
    expect(updateEventSchema.safeParse({}).success).toBe(false);
    expect(updateEventSchema.safeParse({ venue: 'Wankhede Net 2' }).success).toBe(true);
  });
});

describe('Team events RBAC & team isolation', () => {
  it('blocks non-coach players from creating events with 403 FORBIDDEN', async () => {
    mockSelectLimit.mockReset();
    mockSelectLimit.mockResolvedValueOnce([{ role: 'player' }]);

    const { createTeamEvent } = await import('../src/lib/services/events.service');
    await expect(
      createTeamEvent('team-1', 'user-player', {
        title: 'Net Session',
        venue: 'Local Turf',
        eventAt: '2026-12-31T09:00:00.000Z',
      }),
    ).rejects.toThrow(AppError);
  });

  it('allows any team member to list events in read-only mode', async () => {
    mockSelectLimit.mockReset();
    mockSelectOrderBy.mockReset();

    mockSelectLimit.mockResolvedValueOnce([{ role: 'player' }]);
    mockSelectOrderBy.mockResolvedValueOnce([
      {
        id: 'ev-1',
        teamId: 'team-1',
        title: 'Turf Match',
        venue: 'Andheri Turf',
        eventAt: new Date('2026-12-31T09:00:00.000Z'),
        createdBy: 'coach-1',
        createdAt: new Date('2026-12-30T09:00:00.000Z'),
        updatedAt: new Date('2026-12-30T09:00:00.000Z'),
      },
    ]);

    const { listTeamEvents } = await import('../src/lib/services/events.service');
    const result = await listTeamEvents('team-1', 'user-player');

    expect(result.role).toBe('player');
    expect(result.events).toHaveLength(1);
    expect(result.events[0]?.title).toBe('Turf Match');
  });

  it('returns 404 NOT_FOUND when deleting an event outside the team', async () => {
    mockSelectLimit.mockReset();
    mockDeleteReturning.mockReset();

    mockSelectLimit.mockResolvedValueOnce([{ role: 'coach' }]);
    mockDeleteReturning.mockResolvedValueOnce([]);

    const { deleteTeamEvent } = await import('../src/lib/services/events.service');
    await expect(deleteTeamEvent('team-1', 'ev-other-team', 'coach-1')).rejects.toThrow(AppError);
  });
});
