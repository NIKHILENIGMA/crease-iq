import { describe, expect, it, vi } from 'vitest';
import { getPlayerSpecialty } from '../src/lib/validators/teams';

const mockDb = vi.hoisted(() => ({
  select: vi.fn(),
}));

vi.mock('@/db', () => ({
  db: mockDb,
}));

import { getTeamRoster } from '../src/lib/services/team.service';

describe('getPlayerSpecialty', () => {
  it('uses explicit playingRole even when bowlingStyle is also set for a batsman', () => {
    expect(
      getPlayerSpecialty({
        playingRole: 'batsman',
        battingStyle: 'Right-hand bat',
        bowlingStyle: 'Right-arm off-spin',
      }),
    ).toBe('Batsman');
  });

  it('uses explicit playingRole even when battingStyle is also set for a bowler', () => {
    expect(
      getPlayerSpecialty({
        playingRole: 'bowler',
        battingStyle: 'Right-hand bat',
        bowlingStyle: 'Right-arm fast',
      }),
    ).toBe('Bowler');
  });

  it('uses explicit playingRole when styles are not selected', () => {
    expect(
      getPlayerSpecialty({
        playingRole: 'batsman',
        battingStyle: null,
        bowlingStyle: null,
      }),
    ).toBe('Batsman');
    expect(
      getPlayerSpecialty({
        playingRole: 'bowler',
        battingStyle: null,
        bowlingStyle: null,
      }),
    ).toBe('Bowler');
    expect(
      getPlayerSpecialty({
        playingRole: 'all_rounder',
        battingStyle: null,
        bowlingStyle: null,
      }),
    ).toBe('All-Rounder');
    expect(
      getPlayerSpecialty({
        playingRole: 'wicketkeeper',
        battingStyle: 'Right-hand bat',
        bowlingStyle: null,
      }),
    ).toBe('Wicketkeeper');
  });

  it('falls back to batting/bowling styles only when playingRole is null', () => {
    expect(
      getPlayerSpecialty({
        playingRole: null,
        battingStyle: 'Left-hand bat',
        bowlingStyle: null,
      }),
    ).toBe('Batsman');
    expect(
      getPlayerSpecialty({
        playingRole: null,
        battingStyle: null,
        bowlingStyle: 'Left-arm orthodox',
      }),
    ).toBe('Bowler');
    expect(
      getPlayerSpecialty({
        playingRole: null,
        battingStyle: 'Right-hand bat',
        bowlingStyle: 'Right-arm medium',
      }),
    ).toBe('All-Rounder');
    expect(
      getPlayerSpecialty({
        playingRole: null,
        battingStyle: null,
        bowlingStyle: null,
      }),
    ).toBe('Squad Player');
  });
});

describe('getTeamRoster', () => {
  it('returns playingRole on each player profile', async () => {
    mockDb.select
      .mockReturnValueOnce({
        from: () => ({
          where: () => ({
            limit: async () => [{ role: 'player' }],
          }),
        }),
      })
      .mockReturnValueOnce({
        from: () => ({
          leftJoin: () => ({
            where: async () => [
              {
                id: 'p-1',
                teamId: 'team-1',
                userId: 'user-1',
                displayName: 'Virat',
                email: 'virat@example.com',
                imageUrl: null,
                jerseyNumber: 18,
                playingRole: 'batsman',
                battingStyle: 'Right-hand bat',
                bowlingStyle: 'Right-arm medium',
                isActive: true,
              },
            ],
          }),
        }),
      });

    const roster = await getTeamRoster('team-1', 'user-1');
    expect(roster.players[0]?.playingRole).toBe('batsman');
  });
});
