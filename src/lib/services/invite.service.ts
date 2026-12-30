import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { member, playerProfiles, teamInviteLinks, user } from '@/db/schema';
import { AppError } from '@/lib/http/envelope';
import { isValidTeamRole, requireTeamRole } from '@/lib/services/team.service';
import type { CreatedInviteDto, CreateInviteInput, TeamRole } from '@/lib/validators/teams';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function hashInviteToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

export function isTokenExpired(expiresAt: Date, now: Date = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

export function computeInviteExpiry(now: Date = new Date()): Date {
  return new Date(now.getTime() + SEVEN_DAYS_MS);
}

export async function createInvite(
  teamId: string,
  callerUserId: string,
  _input: CreateInviteInput,
): Promise<CreatedInviteDto> {
  await requireTeamRole(teamId, callerUserId, ['coach']);

  const rawToken = randomBytes(32).toString('hex');
  const tokenHash = hashInviteToken(rawToken);
  const expiresAt = computeInviteExpiry();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

  await db.insert(teamInviteLinks).values({
    teamId,
    tokenHash,
    createdBy: callerUserId,
    expiresAt,
  });

  return {
    inviteUrl: `${appUrl}/join?token=${rawToken}`,
    expiresAt: expiresAt.toISOString(),
    type: 'team_join',
  };
}

export async function acceptInvite(
  userId: string,
  rawToken: string,
): Promise<{ teamId: string; role: TeamRole }> {
  const tokenHash = hashInviteToken(rawToken);
  const now = new Date();

  const inviteRows = await db
    .select({
      id: teamInviteLinks.id,
      teamId: teamInviteLinks.teamId,
      expiresAt: teamInviteLinks.expiresAt,
      revokedAt: teamInviteLinks.revokedAt,
    })
    .from(teamInviteLinks)
    .where(eq(teamInviteLinks.tokenHash, tokenHash))
    .limit(1);

  const invite = inviteRows[0];
  if (!invite) {
    throw new AppError('NOT_FOUND', 'Invite link not found', 404);
  }
  if (invite.revokedAt !== null) {
    throw new AppError('GONE', 'This invite link has been revoked', 410);
  }
  if (isTokenExpired(invite.expiresAt, now)) {
    throw new AppError('GONE', 'This invite link has expired', 410);
  }

  const existingMembership = await db
    .select({ role: member.role })
    .from(member)
    .where(and(eq(member.organizationId, invite.teamId), eq(member.userId, userId)))
    .limit(1);

  if (existingMembership.length > 0) {
    const existingRole = existingMembership[0]?.role ?? 'player';
    return {
      teamId: invite.teamId,
      role: isValidTeamRole(existingRole) ? existingRole : 'player',
    };
  }

  await db.insert(member).values({
    id: randomUUID(),
    organizationId: invite.teamId,
    userId,
    role: 'player',
  });

  const existingProfile = await db
    .select({ id: playerProfiles.id })
    .from(playerProfiles)
    .where(and(eq(playerProfiles.teamId, invite.teamId), eq(playerProfiles.userId, userId)))
    .limit(1);

  if (existingProfile.length === 0) {
    const userRows = await db
      .select({
        name: user.name,
        playingRole: user.playingRole,
        battingStyle: user.battingStyle,
        bowlingStyle: user.bowlingStyle,
      })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1);

    await db.insert(playerProfiles).values({
      teamId: invite.teamId,
      userId,
      displayName: userRows[0]?.name ?? 'Player',
      playingRole: userRows[0]?.playingRole ?? null,
      battingStyle: userRows[0]?.battingStyle ?? null,
      bowlingStyle: userRows[0]?.bowlingStyle ?? null,
      isActive: true,
    });
  } else {
    await db
      .update(playerProfiles)
      .set({ isActive: true, updatedAt: now })
      .where(eq(playerProfiles.id, existingProfile[0].id));
  }

  return { teamId: invite.teamId, role: 'player' };
}
