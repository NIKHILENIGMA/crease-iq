import { describe, expect, it, vi } from 'vitest';
import { user } from '../src/db/schema/auth';
import {
  playingRoleSchema,
  updateProfileSettingsSchema,
  uploadSignatureRequestSchema,
} from '../src/lib/validators/settings';

const mockTxUpdate = vi.fn();
const mockSet = vi.fn();
const mockWhere = vi.fn();
const mockReturning = vi.fn();

vi.mock('@/db', () => ({
  db: {
    select: vi.fn(),
    transaction: async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        update: (...args: unknown[]) => {
          mockTxUpdate(...args);
          return {
            set: (payload: unknown) => {
              mockSet(payload);
              return {
                where: (...wArgs: unknown[]) => {
                  mockWhere(...wArgs);
                  return {
                    returning: mockReturning,
                  };
                },
              };
            },
          };
        },
      }),
  },
}));

describe('Settings Zod validators & schema defaults', () => {
  it('validates playingRole enum values', () => {
    expect(playingRoleSchema.safeParse('batsman').success).toBe(true);
    expect(playingRoleSchema.safeParse('bowler').success).toBe(true);
    expect(playingRoleSchema.safeParse('all_rounder').success).toBe(true);
    expect(playingRoleSchema.safeParse('wicketkeeper').success).toBe(true);
    expect(playingRoleSchema.safeParse('captain').success).toBe(false);
  });

  it('rejects empty update payloads and invalid field values', () => {
    expect(updateProfileSettingsSchema.safeParse({}).success).toBe(false);
    expect(updateProfileSettingsSchema.safeParse({ name: 'A' }).success).toBe(false);
    expect(updateProfileSettingsSchema.safeParse({ image: 'not-a-url' }).success).toBe(false);
  });

  it('accepts valid partial profile updates and nullable resets', () => {
    const res = updateProfileSettingsSchema.safeParse({
      name: 'Nikhil Harmalkar',
      playingRole: 'all_rounder',
      battingStyle: 'Right-hand bat',
      bowlingStyle: null,
      emailNotificationsEnabled: false,
    });
    expect(res.success).toBe(true);
  });

  it('validates avatar upload signature requests', () => {
    expect(uploadSignatureRequestSchema.safeParse({ purpose: 'avatar' }).success).toBe(true);
    expect(uploadSignatureRequestSchema.safeParse({}).data?.purpose).toBe('team_logo');
  });

  it('defaults emailNotificationsEnabled to true in user schema', () => {
    expect(user.emailNotificationsEnabled.default).toBe(true);
    expect(user.emailNotificationsEnabled.notNull).toBe(true);
  });
});

describe('Settings service global sync behavior', () => {
  it('syncs name, playingRole, battingStyle, and bowlingStyle to player_profiles', async () => {
    mockTxUpdate.mockClear();
    mockSet.mockClear();
    mockWhere.mockClear();
    mockReturning.mockReset();

    mockReturning.mockResolvedValueOnce([
      {
        id: 'user-1',
        email: 'nikhil@example.com',
        name: 'Nikhil H',
        emailVerified: true,
        image: null,
        playingRole: 'all_rounder',
        battingStyle: 'Right-hand bat',
        bowlingStyle: 'Right-arm medium',
        emailNotificationsEnabled: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const { updateUserProfileSettings } = await import('../src/lib/services/settings.service');
    const updated = await updateUserProfileSettings('user-1', {
      name: 'Nikhil H',
      playingRole: 'all_rounder',
      battingStyle: 'Right-hand bat',
      bowlingStyle: 'Right-arm medium',
    });

    expect(updated.playingRole).toBe('all_rounder');
    expect(mockTxUpdate).toHaveBeenCalledTimes(2);
    expect(mockSet).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        displayName: 'Nikhil H',
        playingRole: 'all_rounder',
        battingStyle: 'Right-hand bat',
        bowlingStyle: 'Right-arm medium',
      }),
    );
  });

  it('skips player_profiles update when only notification preferences change', async () => {
    mockTxUpdate.mockClear();
    mockSet.mockClear();
    mockWhere.mockClear();
    mockReturning.mockReset();

    mockReturning.mockResolvedValueOnce([
      {
        id: 'user-1',
        email: 'nikhil@example.com',
        name: 'Nikhil H',
        emailVerified: true,
        image: null,
        playingRole: null,
        battingStyle: null,
        bowlingStyle: null,
        emailNotificationsEnabled: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const { updateUserProfileSettings } = await import('../src/lib/services/settings.service');
    const updated = await updateUserProfileSettings('user-1', {
      emailNotificationsEnabled: false,
    });

    expect(updated.emailNotificationsEnabled).toBe(false);
    expect(mockTxUpdate).toHaveBeenCalledTimes(1);
  });
});
