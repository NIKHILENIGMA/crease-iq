import { createHash, randomUUID } from 'node:crypto';
import { and, eq, sql } from 'drizzle-orm';
import { db } from '@/db';
import { member, organization, playerProfiles, user } from '@/db/schema';
import { AppError } from '@/lib/http/envelope';
import type {
  CloudinarySignatureDto,
  CreateTeamInput,
  PlayerProfileDto,
  TeamMemberDto,
  TeamRole,
  TeamSummaryDto,
  UpdateTeamInput,
} from '@/lib/validators/teams';

function toSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = randomUUID().slice(0, 6);
  return `${base || 'team'}-${suffix}`;
}

function normalizeVenues(venues: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const venue of venues) {
    const trimmed = venue.trim();
    const key = trimmed.toLowerCase();
    if (trimmed && !seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

function parseTeamMetadata(raw: string | null): { venues: string[] } {
  if (!raw) return { venues: [] };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'venues' in parsed &&
      Array.isArray(parsed.venues)
    ) {
      return {
        venues: normalizeVenues(
          parsed.venues.filter((item): item is string => typeof item === 'string'),
        ),
      };
    }
  } catch {
    return { venues: [] };
  }
  return { venues: [] };
}

function serializeTeamMetadata(raw: string | null, venues: string[]): string {
  let base: Record<string, unknown> = {};
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        base = { ...parsed };
      }
    } catch {
      base = {};
    }
  }
  return JSON.stringify({ ...base, venues: normalizeVenues(venues) });
}

export function isValidTeamRole(role: string): role is TeamRole {
  return role === 'coach' || role === 'scorer' || role === 'player';
}

export async function requireTeamRole(
  teamId: string,
  userId: string,
  allowedRoles: readonly TeamRole[],
): Promise<TeamRole> {
  const rows = await db
    .select({ role: member.role })
    .from(member)
    .where(and(eq(member.organizationId, teamId), eq(member.userId, userId)))
    .limit(1);

  const membership = rows[0];
  if (!membership || !isValidTeamRole(membership.role)) {
    throw new AppError('FORBIDDEN', 'You are not a member of this team', 403);
  }

  if (!allowedRoles.includes(membership.role)) {
    throw new AppError('FORBIDDEN', 'Insufficient team permissions for this action', 403);
  }

  return membership.role;
}

export function assertCanChangeRole(
  currentRole: TeamRole,
  nextRole: TeamRole,
  coachCount: number,
): void {
  if (currentRole === 'coach' && nextRole !== 'coach' && coachCount <= 1) {
    throw new AppError('CONFLICT', 'Cannot demote the last remaining coach of a team', 409);
  }
}

export async function createTeam(userId: string, input: CreateTeamInput): Promise<TeamSummaryDto> {
  const teamId = randomUUID();
  const memberId = randomUUID();
  const slug = toSlug(input.name);
  const logoUrl = input.logoUrl ?? null;

  await db.insert(organization).values({
    id: teamId,
    name: input.name,
    slug,
    logo: logoUrl,
  });
  await db.insert(member).values({
    id: memberId,
    organizationId: teamId,
    userId,
    role: 'coach',
  });

  const userRows = await db
    .select({ name: user.name })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  await db.insert(playerProfiles).values({
    teamId,
    userId,
    displayName: userRows[0]?.name ?? 'Coach',
  });

  return {
    teamId,
    name: input.name,
    slug,
    logoUrl,
    role: 'coach',
    venues: [],
  };
}

export async function listUserTeams(userId: string): Promise<TeamSummaryDto[]> {
  const rows = await db
    .select({
      teamId: organization.id,
      name: organization.name,
      slug: organization.slug,
      logoUrl: organization.logo,
      metadata: organization.metadata,
      role: member.role,
    })
    .from(member)
    .innerJoin(organization, eq(member.organizationId, organization.id))
    .where(eq(member.userId, userId));

  return rows.map((row) => ({
    teamId: row.teamId,
    name: row.name,
    slug: row.slug,
    logoUrl: row.logoUrl,
    role: isValidTeamRole(row.role) ? row.role : 'player',
    venues: parseTeamMetadata(row.metadata).venues,
  }));
}

export async function getTeamRoster(
  teamId: string,
  callerUserId: string,
): Promise<{
  role: TeamRole;
  players: PlayerProfileDto[];
  members: TeamMemberDto[];
}> {
  const callerRole = await requireTeamRole(teamId, callerUserId, ['coach', 'scorer', 'player']);

  const players = await db
    .select({
      id: playerProfiles.id,
      teamId: playerProfiles.teamId,
      userId: playerProfiles.userId,
      displayName: playerProfiles.displayName,
      email: user.email,
      imageUrl: user.image,
      jerseyNumber: playerProfiles.jerseyNumber,
      playingRole: playerProfiles.playingRole,
      battingStyle: playerProfiles.battingStyle,
      bowlingStyle: playerProfiles.bowlingStyle,
      isActive: playerProfiles.isActive,
    })
    .from(playerProfiles)
    .leftJoin(user, eq(playerProfiles.userId, user.id))
    .where(and(eq(playerProfiles.teamId, teamId), eq(playerProfiles.isActive, true)));

  if (callerRole !== 'coach') {
    return { role: callerRole, players, members: [] };
  }

  const memberRows = await db
    .select({
      memberId: member.id,
      userId: member.userId,
      name: user.name,
      email: user.email,
      role: member.role,
    })
    .from(member)
    .innerJoin(user, eq(member.userId, user.id))
    .where(eq(member.organizationId, teamId));

  const members: TeamMemberDto[] = memberRows.map((row) => ({
    memberId: row.memberId,
    userId: row.userId,
    name: row.name,
    email: row.email,
    role: isValidTeamRole(row.role) ? row.role : 'player',
  }));

  return { role: callerRole, players, members };
}

export async function updateMemberRole(
  teamId: string,
  memberId: string,
  callerUserId: string,
  nextRole: TeamRole,
): Promise<TeamMemberDto> {
  await requireTeamRole(teamId, callerUserId, ['coach']);

  const targetRows = await db
    .select({
      memberId: member.id,
      userId: member.userId,
      role: member.role,
      name: user.name,
      email: user.email,
    })
    .from(member)
    .innerJoin(user, eq(member.userId, user.id))
    .where(and(eq(member.id, memberId), eq(member.organizationId, teamId)))
    .limit(1);

  const target = targetRows[0];
  if (!target) {
    throw new AppError('NOT_FOUND', 'Team member not found', 404);
  }

  const currentRole: TeamRole = isValidTeamRole(target.role) ? target.role : 'player';

  if (currentRole === 'coach' && nextRole !== 'coach') {
    const countRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(member)
      .where(and(eq(member.organizationId, teamId), eq(member.role, 'coach')));
    const coachCount = countRows[0]?.count ?? 0;
    assertCanChangeRole(currentRole, nextRole, coachCount);
  }

  await db
    .update(member)
    .set({ role: nextRole })
    .where(and(eq(member.id, memberId), eq(member.organizationId, teamId)));

  return {
    memberId: target.memberId,
    userId: target.userId,
    name: target.name,
    email: target.email,
    role: nextRole,
  };
}

export function assertCanKickMember(targetUserId: string, callerUserId: string): void {
  if (targetUserId === callerUserId) {
    throw new AppError('CONFLICT', 'You cannot remove yourself from the team', 409);
  }
}

export async function kickTeamMember(
  teamId: string,
  memberId: string,
  callerUserId: string,
): Promise<{ memberId: string; userId: string; removed: true }> {
  await requireTeamRole(teamId, callerUserId, ['coach']);

  const targetRows = await db
    .select({
      memberId: member.id,
      userId: member.userId,
    })
    .from(member)
    .where(and(eq(member.id, memberId), eq(member.organizationId, teamId)))
    .limit(1);

  const target = targetRows[0];
  if (!target) {
    throw new AppError('NOT_FOUND', 'Team member not found', 404);
  }

  assertCanKickMember(target.userId, callerUserId);

  await db.transaction(async (tx) => {
    await tx.delete(member).where(and(eq(member.id, memberId), eq(member.organizationId, teamId)));

    await tx
      .update(playerProfiles)
      .set({ isActive: false, updatedAt: new Date() })
      .where(and(eq(playerProfiles.teamId, teamId), eq(playerProfiles.userId, target.userId)));
  });

  return {
    memberId: target.memberId,
    userId: target.userId,
    removed: true,
  };
}

export async function generateCloudinaryLogoSignature(
  callerUserId: string,
  teamId?: string,
): Promise<CloudinarySignatureDto> {
  if (teamId) {
    await requireTeamRole(teamId, callerUserId, ['coach']);
  }

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new AppError('INTERNAL_ERROR', 'Cloudinary upload is not configured', 500);
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'team-logos';
  const payloadToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = createHash('sha1').update(payloadToSign).digest('hex');

  return {
    signature,
    timestamp,
    cloudName,
    apiKey,
    folder,
  };
}

export async function updateTeamDetails(
  teamId: string,
  callerUserId: string,
  input: UpdateTeamInput,
): Promise<TeamSummaryDto> {
  await requireTeamRole(teamId, callerUserId, ['coach']);

  const existing = await db
    .select({
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      logo: organization.logo,
      metadata: organization.metadata,
    })
    .from(organization)
    .where(eq(organization.id, teamId))
    .limit(1);

  const team = existing[0];
  if (!team) {
    throw new AppError('NOT_FOUND', 'Team not found', 404);
  }

  const nextName = input.name ?? team.name;
  const nextLogo = input.logoUrl !== undefined ? input.logoUrl : team.logo;
  const nextMetadata =
    input.venues !== undefined ? serializeTeamMetadata(team.metadata, input.venues) : team.metadata;

  const [updated] = await db
    .update(organization)
    .set({
      name: nextName,
      logo: nextLogo,
      metadata: nextMetadata,
    })
    .where(eq(organization.id, teamId))
    .returning({
      teamId: organization.id,
      name: organization.name,
      slug: organization.slug,
      logoUrl: organization.logo,
      metadata: organization.metadata,
    });

  if (!updated) {
    throw new AppError('NOT_FOUND', 'Team not found', 404);
  }

  return {
    teamId: updated.teamId,
    name: updated.name,
    slug: updated.slug,
    logoUrl: updated.logoUrl,
    role: 'coach',
    venues: parseTeamMetadata(updated.metadata).venues,
  };
}
