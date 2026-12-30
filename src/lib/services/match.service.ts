import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { innings, matches, matchPhases, matchSquads, playerProfiles } from '@/db/schema';
import { AppError } from '@/lib/http/envelope';
import { requireTeamRole } from '@/lib/services/team.service';
import {
  type CreateMatchInput,
  type InningsSide,
  type InningsSummaryDto,
  type MatchPhaseDto,
  type MatchStatus,
  type MatchSummaryDto,
  resolveMatchPhases,
  type UpdateMatchStatusInput,
} from '@/lib/validators/matches';

export function assertValidMatchStatusTransition(
  currentStatus: MatchStatus,
  nextStatus: UpdateMatchStatusInput['status'],
): void {
  if (currentStatus === 'completed' || currentStatus === 'abandoned') {
    throw new AppError(
      'CONFLICT',
      `Cannot transition a match that is already ${currentStatus}`,
      422,
    );
  }
  if (currentStatus === nextStatus) {
    throw new AppError('CONFLICT', `Match is already ${nextStatus}`, 422);
  }
}

async function verifyTeamPlayers(teamId: string, playerIds: string[]): Promise<void> {
  if (playerIds.length === 0) return;

  const uniqueIds = [...new Set(playerIds)];
  const rows = await db
    .select({ id: playerProfiles.id })
    .from(playerProfiles)
    .where(
      and(
        eq(playerProfiles.teamId, teamId),
        eq(playerProfiles.isActive, true),
        inArray(playerProfiles.id, uniqueIds),
      ),
    );

  if (rows.length !== uniqueIds.length) {
    throw new AppError(
      'VALIDATION_ERROR',
      'One or more selected players do not belong to this active team roster',
      400,
    );
  }
}

function buildSquadRows(matchId: string, input: CreateMatchInput) {
  if (input.matchType === 'external') {
    const homeRows = (input.homeSquad ?? []).map((entry, idx) => ({
      matchId,
      side: 'home' as InningsSide,
      playerProfileId: entry.playerProfileId,
      placeholderName: null,
      battingOrder: entry.battingOrder ?? idx + 1,
    }));
    const awayRows = (input.awaySquad ?? []).map((entry, idx) => ({
      matchId,
      side: 'away' as InningsSide,
      playerProfileId: null,
      placeholderName: entry.placeholderName,
      battingOrder: entry.battingOrder ?? idx + 1,
    }));
    return [...homeRows, ...awayRows];
  }

  const squadARows = (input.squadA ?? []).map((entry, idx) => ({
    matchId,
    side: 'squad_a' as InningsSide,
    playerProfileId: entry.playerProfileId,
    placeholderName: null,
    battingOrder: entry.battingOrder ?? idx + 1,
  }));
  const squadBRows = (input.squadB ?? []).map((entry, idx) => ({
    matchId,
    side: 'squad_b' as InningsSide,
    playerProfileId: entry.playerProfileId,
    placeholderName: null,
    battingOrder: entry.battingOrder ?? idx + 1,
  }));
  return [...squadARows, ...squadBRows];
}

export async function createMatch(
  teamId: string,
  callerUserId: string,
  input: CreateMatchInput,
): Promise<MatchSummaryDto> {
  await requireTeamRole(teamId, callerUserId, ['coach']);

  const rosterIds =
    input.matchType === 'external'
      ? (input.homeSquad ?? []).map((p) => p.playerProfileId)
      : [
          ...(input.squadA ?? []).map((p) => p.playerProfileId),
          ...(input.squadB ?? []).map((p) => p.playerProfileId),
        ];

  await verifyTeamPlayers(teamId, rosterIds);

  const [createdMatch] = await db
    .insert(matches)
    .values({
      teamId,
      title: input.title,
      matchType: input.matchType,
      opponentName: input.matchType === 'external' ? (input.opponentName ?? null) : null,
      oversLimit: input.oversLimit,
      status: 'scheduled',
      matchDate: input.matchDate,
      createdBy: callerUserId,
    })
    .returning();

  const resolvedPhases = resolveMatchPhases(input.oversLimit, input.phases);
  const insertedPhases = await db
    .insert(matchPhases)
    .values(
      resolvedPhases.map((phase, idx) => ({
        matchId: createdMatch.id,
        name: phase.name,
        startOver: phase.startOver,
        endOver: phase.endOver,
        sortOrder: idx + 1,
      })),
    )
    .returning();

  const squadRows = buildSquadRows(createdMatch.id, input);
  await db.insert(matchSquads).values(squadRows);

  return {
    id: createdMatch.id,
    teamId: createdMatch.teamId,
    title: createdMatch.title,
    matchType: createdMatch.matchType,
    opponentName: createdMatch.opponentName,
    oversLimit: createdMatch.oversLimit,
    status: createdMatch.status,
    matchDate: createdMatch.matchDate,
    phases: insertedPhases.map((p) => ({
      id: p.id,
      name: p.name,
      startOver: p.startOver,
      endOver: p.endOver,
      sortOrder: p.sortOrder,
    })),
    innings: [],
    squadCount: squadRows.length,
    createdAt: createdMatch.createdAt.toISOString(),
  };
}

export async function listTeamMatches(
  teamId: string,
  callerUserId: string,
): Promise<MatchSummaryDto[]> {
  await requireTeamRole(teamId, callerUserId, ['coach', 'scorer', 'player']);

  const matchRows = await db
    .select()
    .from(matches)
    .where(and(eq(matches.teamId, teamId), isNull(matches.deletedAt)))
    .orderBy(desc(matches.matchDate), desc(matches.createdAt));

  if (matchRows.length === 0) {
    return [];
  }

  const matchIds = matchRows.map((m) => m.id);

  const [phaseRows, inningsRows, squadRows] = await Promise.all([
    db
      .select()
      .from(matchPhases)
      .where(inArray(matchPhases.matchId, matchIds))
      .orderBy(asc(matchPhases.sortOrder)),
    db
      .select()
      .from(innings)
      .where(inArray(innings.matchId, matchIds))
      .orderBy(asc(innings.inningsNumber)),
    db
      .select({ matchId: matchSquads.matchId })
      .from(matchSquads)
      .where(inArray(matchSquads.matchId, matchIds)),
  ]);

  const phasesByMatch = new Map<string, MatchPhaseDto[]>();
  for (const p of phaseRows) {
    const list = phasesByMatch.get(p.matchId) ?? [];
    list.push({
      id: p.id,
      name: p.name,
      startOver: p.startOver,
      endOver: p.endOver,
      sortOrder: p.sortOrder,
    });
    phasesByMatch.set(p.matchId, list);
  }

  const inningsByMatch = new Map<string, InningsSummaryDto[]>();
  for (const inn of inningsRows) {
    const list = inningsByMatch.get(inn.matchId) ?? [];
    list.push({
      id: inn.id,
      inningsNumber: inn.inningsNumber,
      battingSide: inn.battingSide,
      bowlingSide: inn.bowlingSide,
      totalRuns: inn.totalRuns,
      totalWickets: inn.totalWickets,
      legalBalls: inn.legalBalls,
      isCompleted: inn.isCompleted,
    });
    inningsByMatch.set(inn.matchId, list);
  }

  const squadCountByMatch = new Map<string, number>();
  for (const sq of squadRows) {
    squadCountByMatch.set(sq.matchId, (squadCountByMatch.get(sq.matchId) ?? 0) + 1);
  }

  return matchRows.map((m) => ({
    id: m.id,
    teamId: m.teamId,
    title: m.title,
    matchType: m.matchType,
    opponentName: m.opponentName,
    oversLimit: m.oversLimit,
    status: m.status,
    matchDate: m.matchDate,
    phases: phasesByMatch.get(m.id) ?? [],
    innings: inningsByMatch.get(m.id) ?? [],
    squadCount: squadCountByMatch.get(m.id) ?? 0,
    createdAt: m.createdAt.toISOString(),
  }));
}

export async function updateMatchStatus(
  matchId: string,
  callerUserId: string,
  input: UpdateMatchStatusInput,
): Promise<MatchSummaryDto> {
  const existingRows = await db
    .select()
    .from(matches)
    .where(and(eq(matches.id, matchId), isNull(matches.deletedAt)))
    .limit(1);

  const existing = existingRows[0];
  if (!existing) {
    throw new AppError('NOT_FOUND', 'Match not found', 404);
  }

  await requireTeamRole(existing.teamId, callerUserId, ['coach']);
  assertValidMatchStatusTransition(existing.status, input.status);

  const shouldSetEndedBy = input.status === 'completed' || input.status === 'abandoned';

  const [updated] = await db
    .update(matches)
    .set({
      status: input.status,
      endedBy: shouldSetEndedBy ? callerUserId : existing.endedBy,
      updatedAt: new Date(),
    })
    .where(eq(matches.id, matchId))
    .returning();

  if (existing.status === 'scheduled' && input.status === 'live') {
    const existingInnings = await db
      .select({ id: innings.id })
      .from(innings)
      .where(eq(innings.matchId, matchId))
      .limit(1);

    if (existingInnings.length === 0) {
      let firstBatting: InningsSide = existing.matchType === 'external' ? 'home' : 'squad_a';
      if (input.firstBattingSide) {
        const validSides: InningsSide[] =
          existing.matchType === 'external' ? ['home', 'away'] : ['squad_a', 'squad_b'];
        if (!validSides.includes(input.firstBattingSide)) {
          throw new AppError(
            'VALIDATION_ERROR',
            `Invalid firstBattingSide "${input.firstBattingSide}" for ${existing.matchType} match`,
            422,
          );
        }
        firstBatting = input.firstBattingSide;
      }

      const firstBowling: InningsSide =
        existing.matchType === 'external'
          ? firstBatting === 'home'
            ? 'away'
            : 'home'
          : firstBatting === 'squad_a'
            ? 'squad_b'
            : 'squad_a';

      await db.insert(innings).values([
        {
          matchId,
          inningsNumber: 1,
          battingSide: firstBatting,
          bowlingSide: firstBowling,
        },
        {
          matchId,
          inningsNumber: 2,
          battingSide: firstBowling,
          bowlingSide: firstBatting,
        },
      ]);
    }
  }

  const [phaseRows, inningsRows, squadRows] = await Promise.all([
    db
      .select()
      .from(matchPhases)
      .where(eq(matchPhases.matchId, matchId))
      .orderBy(asc(matchPhases.sortOrder)),
    db
      .select()
      .from(innings)
      .where(eq(innings.matchId, matchId))
      .orderBy(asc(innings.inningsNumber)),
    db.select({ id: matchSquads.id }).from(matchSquads).where(eq(matchSquads.matchId, matchId)),
  ]);

  return {
    id: updated.id,
    teamId: updated.teamId,
    title: updated.title,
    matchType: updated.matchType,
    opponentName: updated.opponentName,
    oversLimit: updated.oversLimit,
    status: updated.status,
    matchDate: updated.matchDate,
    phases: phaseRows.map((p) => ({
      id: p.id,
      name: p.name,
      startOver: p.startOver,
      endOver: p.endOver,
      sortOrder: p.sortOrder,
    })),
    innings: inningsRows.map((inn) => ({
      id: inn.id,
      inningsNumber: inn.inningsNumber,
      battingSide: inn.battingSide,
      bowlingSide: inn.bowlingSide,
      totalRuns: inn.totalRuns,
      totalWickets: inn.totalWickets,
      legalBalls: inn.legalBalls,
      isCompleted: inn.isCompleted,
    })),
    squadCount: squadRows.length,
    createdAt: updated.createdAt.toISOString(),
  };
}

export function assertCanDeleteMatch(status: MatchStatus): void {
  if (status === 'live') {
    throw new AppError(
      'CONFLICT',
      'Live matches cannot be deleted. End or abandon the match first.',
      422,
    );
  }
}

export async function softDeleteMatch(
  matchId: string,
  callerUserId: string,
): Promise<{ id: string; deletedAt: string }> {
  const [existing] = await db
    .select()
    .from(matches)
    .where(and(eq(matches.id, matchId), isNull(matches.deletedAt)))
    .limit(1);

  if (!existing) {
    throw new AppError('NOT_FOUND', 'Match not found', 404);
  }

  await requireTeamRole(existing.teamId, callerUserId, ['coach']);
  assertCanDeleteMatch(existing.status);

  const now = new Date();
  await db
    .update(matches)
    .set({ deletedAt: now, updatedAt: now })
    .where(and(eq(matches.id, matchId), isNull(matches.deletedAt)));

  return {
    id: existing.id,
    deletedAt: now.toISOString(),
  };
}
