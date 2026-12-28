import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { playerProfiles, user } from '@/db/schema';
import { AppError } from '@/lib/http/envelope';
import type { ProfileSettingsDto, UpdateProfileSettingsInput } from '@/lib/validators/settings';

function toProfileSettingsDto(row: typeof user.$inferSelect): ProfileSettingsDto {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    image: row.image ?? null,
    playingRole: row.playingRole ?? null,
    battingStyle: row.battingStyle ?? null,
    bowlingStyle: row.bowlingStyle ?? null,
    emailNotificationsEnabled: row.emailNotificationsEnabled,
  };
}

/**
 * Fetches the authenticated user's global profile, cricket role/styles, and notification settings.
 */
export async function getUserProfileSettings(userId: string): Promise<ProfileSettingsDto> {
  const [found] = await db.select().from(user).where(eq(user.id, userId)).limit(1);
  if (!found) {
    throw new AppError('NOT_FOUND', 'User not found', 404);
  }
  return toProfileSettingsDto(found);
}

/**
 * Updates user profile settings and syncs global name/cricket role/styles across all team player_profiles.
 */
export async function updateUserProfileSettings(
  userId: string,
  input: UpdateProfileSettingsInput,
): Promise<ProfileSettingsDto> {
  return db.transaction(async (tx) => {
    const now = new Date();
    const userUpdates: Partial<typeof user.$inferInsert> = {
      updatedAt: now,
    };

    if (input.name !== undefined) userUpdates.name = input.name;
    if (input.image !== undefined) userUpdates.image = input.image;
    if (input.playingRole !== undefined) userUpdates.playingRole = input.playingRole;
    if (input.battingStyle !== undefined) userUpdates.battingStyle = input.battingStyle;
    if (input.bowlingStyle !== undefined) userUpdates.bowlingStyle = input.bowlingStyle;
    if (input.emailNotificationsEnabled !== undefined) {
      userUpdates.emailNotificationsEnabled = input.emailNotificationsEnabled;
    }

    const [updatedUser] = await tx
      .update(user)
      .set(userUpdates)
      .where(eq(user.id, userId))
      .returning();

    if (!updatedUser) {
      throw new AppError('NOT_FOUND', 'User not found', 404);
    }

    const profileUpdates: Partial<typeof playerProfiles.$inferInsert> = {};
    if (input.name !== undefined) profileUpdates.displayName = input.name;
    if (input.playingRole !== undefined) profileUpdates.playingRole = input.playingRole;
    if (input.battingStyle !== undefined) profileUpdates.battingStyle = input.battingStyle;
    if (input.bowlingStyle !== undefined) profileUpdates.bowlingStyle = input.bowlingStyle;

    if (Object.keys(profileUpdates).length > 0) {
      profileUpdates.updatedAt = now;
      await tx.update(playerProfiles).set(profileUpdates).where(eq(playerProfiles.userId, userId));
    }

    return toProfileSettingsDto(updatedUser);
  });
}
