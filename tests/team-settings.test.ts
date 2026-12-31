import { describe, expect, it, vi } from 'vitest';
import type { AppError } from '../src/lib/http/envelope';
import { updateTeamSchema } from '../src/lib/validators/teams';

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
  update: vi.fn(),
}));

vi.mock('@/db', () => ({
  db: mockDb,
}));

import { updateTeamDetails } from '../src/lib/services/team.service';

describe('updateTeamSchema', () => {
  it('accepts valid name and logoUrl updates', () => {
    expect(updateTeamSchema.safeParse({ name: '  Mumbai Strikers  ' }).success).toBe(true);
    expect(
      updateTeamSchema.safeParse({ logoUrl: 'https://res.cloudinary.com/demo/image/upload/a.png' })
        .success,
    ).toBe(true);
    expect(updateTeamSchema.safeParse({ logoUrl: null }).success).toBe(true);
  });

  it('rejects empty payloads, short names, and invalid URLs', () => {
    expect(updateTeamSchema.safeParse({}).success).toBe(false);
    expect(updateTeamSchema.safeParse({ name: 'A' }).success).toBe(false);
    expect(updateTeamSchema.safeParse({ logoUrl: 'not-a-url' }).success).toBe(false);
  });
});

describe('updateTeamDetails', () => {
  it('rejects non-coach callers with 403 FORBIDDEN', async () => {
    mockDb.select.mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: async () => [{ role: 'player' }],
        }),
      }),
    });

    await expect(updateTeamDetails('team-1', 'user-1', { name: 'New Name' })).rejects.toMatchObject<
      Partial<AppError>
    >({
      code: 'FORBIDDEN',
      status: 403,
    });
  });

  it('throws 404 NOT_FOUND when team does not exist', async () => {
    mockDb.select
      .mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: async () => [{ role: 'coach' }],
          }),
        }),
      })
      .mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: async () => [],
          }),
        }),
      });

    await expect(
      updateTeamDetails('missing-team', 'coach-1', { name: 'New Name' }),
    ).rejects.toMatchObject<Partial<AppError>>({
      code: 'NOT_FOUND',
      status: 404,
    });
  });

  it('updates team name and logoUrl for a coach', async () => {
    mockDb.select
      .mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: async () => [{ role: 'coach' }],
          }),
        }),
      })
      .mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: async () => [
              {
                id: 'team-1',
                name: 'Old Name',
                slug: 'old-name-123456',
                logo: 'https://res.cloudinary.com/demo/image/upload/old.png',
              },
            ],
          }),
        }),
      });

    mockDb.update.mockReturnValueOnce({
      set: () => ({
        where: () => ({
          returning: async () => [
            {
              teamId: 'team-1',
              name: 'Mumbai Strikers',
              slug: 'old-name-123456',
              logoUrl: null,
            },
          ],
        }),
      }),
    });

    const result = await updateTeamDetails('team-1', 'coach-1', {
      name: 'Mumbai Strikers',
      logoUrl: null,
    });

    expect(result).toEqual({
      teamId: 'team-1',
      name: 'Mumbai Strikers',
      slug: 'old-name-123456',
      logoUrl: null,
      role: 'coach',
    });
  });
});
