import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { member, playerClaimTokens, playerProfiles, teamInviteLinks } from '@/db/schema';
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
  input: CreateInviteInput,
): Promise<CreatedInviteDto> {
  await requireTeamRole(teamId, callerUserId, ['coach']);

  const rawToken = randomBytes(32).toString('hex');
  const tokenHash = hashInviteToken(rawToken);
  const expiresAt = computeInviteExpiry();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

  if (input.type === 'team_join') {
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

  const profileId = input.playerProfileId;
  if (!profileId) {
    throw new AppError('VALIDATION_ERROR', 'playerProfileId is required for player_claim', 400);
  }

  const profileRows = await db
    .select({ id: playerProfiles.id, userId: playerProfiles.userId })
    .from(playerProfiles)
    .where(and(eq(playerProfiles.id, profileId), eq(playerProfiles.teamId, teamId)))
    .limit(1);

  const profile = profileRows[0];
  if (!profile) {
    throw new AppError('NOT_FOUND', 'Player profile not found in this team', 404);
  }
  if (profile.userId !== null) {
    throw new AppError('CONFLICT', 'Player profile has already been claimed', 409);
  }

  await db.insert(playerClaimTokens).values({
    playerProfileId: profileId,
    tokenHash,
    expiresAt,
  });

  return {
    inviteUrl: `${appUrl}/join?token=${rawToken}`,
    expiresAt: expiresAt.toISOString(),
    type: 'player_claim',
  };
}

export async function acceptInvite(
  userId: string,
  rawToken: string,
): Promise<{ teamId: string; role: TeamRole; claimedProfileId?: string }> {
  const tokenHash = hashInviteToken(rawToken);
  const now = new Date();

  const claimRows = await db
    .select({
      id: playerClaimTokens.id,
      playerProfileId: playerClaimTokens.playerProfileId,
      expiresAt: playerClaimTokens.expiresAt,
      usedAt: playerClaimTokens.usedAt,
    })
    .from(playerClaimTokens)
    .where(eq(playerClaimTokens.tokenHash, tokenHash))
    .limit(1);

  const claimToken = claimRows[0];
  if (claimToken) {
    if (claimToken.usedAt !== null) {
      throw new AppError('CONFLICT', 'This claim link has already been used', 409);
    }
    if (isTokenExpired(claimToken.expiresAt, now)) {
      throw new AppError('GONE', 'This claim link has expired', 410);
    }

    const updatedTokens = await db
      .update(playerClaimTokens)
      .set({ usedAt: now })
      .where(and(eq(playerClaimTokens.id, claimToken.id), isNull(playerClaimTokens.usedAt)))
      .returning({ id: playerClaimTokens.id });

    if (updatedTokens.length === 0) {
      throw new AppError('CONFLICT', 'This claim link has already been used', 409);
    }

    const profileRows = await db
      .select({
        id: playerProfiles.id,
        teamId: playerProfiles.teamId,
        userId: playerProfiles.userId,
      })
      .from(playerProfiles)
      .where(eq(playerProfiles.id, claimToken.playerProfileId))
      .limit(1);

    const profile = profileRows[0];
    if (!profile) {
      throw new AppError('NOT_FOUND', 'Player profile not found', 404);
    }
    if (profile.userId !== null && profile.userId !== userId) {
      throw new AppError('CONFLICT', 'Player profile has already been claimed', 409);
    }

    const existingMembership = await db
      .select({ role: member.role })
      .from(member)
      .where(and(eq(member.organizationId, profile.teamId), eq(member.userId, userId)))
      .limit(1);

    if (existingMembership.length === 0) {
      await db.batch([
        db
          .update(playerProfiles)
          .set({ userId, updatedAt: now })
          .where(eq(playerProfiles.id, profile.id)),
        db.insert(member).values({
          id: randomUUID(),
          organizationId: profile.teamId,
          userId,
          role: 'player',
        }),
      ]);
      return { teamId: profile.teamId, role: 'player', claimedProfileId: profile.id };
    }

    await db
      .update(playerProfiles)
      .set({ userId, updatedAt: now })
      .where(eq(playerProfiles.id, profile.id));

    const existingRole = existingMembership[0]?.role ?? 'player';
    return {
      teamId: profile.teamId,
      role: isValidTeamRole(existingRole) ? existingRole : 'player',
      claimedProfileId: profile.id,
    };
  }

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

  return { teamId: invite.teamId, role: 'player' };
}
