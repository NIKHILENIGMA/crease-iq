import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { deliveries, innings, matches, matchSquads, playerProfiles } from '@/db/schema';
import { AppError } from '@/lib/http/envelope';
import { requireTeamRole } from '@/lib/services/team.service';
import {
  type InningsTotalsDto,
  isCountedWicket,
  isLegalDelivery,
  type ScorerDeliveryDto,
  type ScorerStateDto,
  type SyncDeliveriesInput,
  type SyncDeliveriesResultDto,
  type UndoDeliveryResultDto,
  type UpdateLastDeliveryInput,
  type WicketType,
} from '@/lib/validators/scoring';

export function computeInningsTotals(
  activeDeliveries: Array<{
    runsBatter: number;
    runsExtras: number;
    isLegalDelivery: boolean;
    wicketType: WicketType;
    isDeleted?: boolean;
  }>,
  oversLimit: number,
  battingSquadCount: number,
  targetRuns?: number,
): InningsTotalsDto {
  let totalRuns = 0;
  let totalWickets = 0;
  let legalBalls = 0;

  for (const ball of activeDeliveries) {
    if (ball.isDeleted) continue;
    totalRuns += ball.runsBatter + ball.runsExtras;
    if (isCountedWicket(ball.wicketType)) {
      totalWickets += 1;
    }
    if (ball.isLegalDelivery) {
      legalBalls += 1;
    }
  }

  const maxBalls = oversLimit * 6;
  const allOutWickets = battingSquadCount >= 2 ? battingSquadCount - 1 : Number.MAX_SAFE_INTEGER;
  const chaseCompleted = targetRuns !== undefined && totalRuns >= targetRuns;
  const isCompleted = legalBalls >= maxBalls || totalWickets >= allOutWickets || chaseCompleted;

  return { totalRuns, totalWickets, legalBalls, isCompleted };
}

async function loadMatchAndInnings(matchId: string, inningsId: string) {
  const [match] = await db.select().from(matches).where(eq(matches.id, matchId)).limit(1);
  if (!match) {
    throw new AppError('NOT_FOUND', 'Match not found', 404);
  }

  const [inningsRow] = await db
    .select()
    .from(innings)
    .where(and(eq(innings.id, inningsId), eq(innings.matchId, matchId)))
    .limit(1);
  if (!inningsRow) {
    throw new AppError('NOT_FOUND', 'Innings not found for this match', 404);
  }

  return { match, inningsRow };
}

async function verifySquadMembersBelongToMatch(
  matchId: string,
  squadIds: Array<string | null | undefined>,
): Promise<void> {
  const uniqueIds = [...new Set(squadIds.filter((id): id is string => Boolean(id)))];
  if (uniqueIds.length === 0) return;

  const rows = await db
    .select({ id: matchSquads.id })
    .from(matchSquads)
    .where(and(eq(matchSquads.matchId, matchId), inArray(matchSquads.id, uniqueIds)));

  if (rows.length !== uniqueIds.length) {
    throw new AppError(
      'VALIDATION_ERROR',
      'One or more squad player IDs do not belong to this match',
      400,
    );
  }
}

export async function getScorerState(
  matchId: string,
  callerUserId: string,
): Promise<ScorerStateDto> {
  const [match] = await db.select().from(matches).where(eq(matches.id, matchId)).limit(1);
  if (!match) {
    throw new AppError('NOT_FOUND', 'Match not found', 404);
  }

  const role = await requireTeamRole(match.teamId, callerUserId, ['coach', 'scorer']);

  const [squadRows, inningsRows] = await Promise.all([
    db
      .select({
        id: matchSquads.id,
        side: matchSquads.side,
        playerProfileId: matchSquads.playerProfileId,
        placeholderName: matchSquads.placeholderName,
        profileName: playerProfiles.displayName,
        battingOrder: matchSquads.battingOrder,
        battingStyle: playerProfiles.battingStyle,
        bowlingStyle: playerProfiles.bowlingStyle,
      })
      .from(matchSquads)
      .leftJoin(playerProfiles, eq(matchSquads.playerProfileId, playerProfiles.id))
      .where(eq(matchSquads.matchId, matchId))
      .orderBy(asc(matchSquads.battingOrder), asc(matchSquads.createdAt)),
    db
      .select()
      .from(innings)
      .where(eq(innings.matchId, matchId))
      .orderBy(asc(innings.inningsNumber)),
  ]);

  const activeInnings =
    inningsRows.find((row) => !row.isCompleted) ?? inningsRows[inningsRows.length - 1] ?? null;

  const deliveryRows = activeInnings
    ? await db
        .select()
        .from(deliveries)
        .where(and(eq(deliveries.inningsId, activeInnings.id), eq(deliveries.isDeleted, false)))
        .orderBy(asc(deliveries.sequenceNumber))
    : [];

  return {
    match: {
      id: match.id,
      teamId: match.teamId,
      title: match.title,
      matchType: match.matchType,
      opponentName: match.opponentName,
      oversLimit: match.oversLimit,
      status: match.status,
    },
    role: role === 'coach' ? 'coach' : 'scorer',
    squads: squadRows.map((row) => ({
      id: row.id,
      side: row.side,
      playerProfileId: row.playerProfileId,
      displayName: row.profileName ?? row.placeholderName ?? 'Unknown Player',
      battingOrder: row.battingOrder,
      battingStyle: row.battingStyle ?? null,
      bowlingStyle: row.bowlingStyle ?? null,
    })),
    innings: inningsRows.map((row) => ({
      id: row.id,
      inningsNumber: row.inningsNumber,
      battingSide: row.battingSide,
      bowlingSide: row.bowlingSide,
      totalRuns: row.totalRuns,
      totalWickets: row.totalWickets,
      legalBalls: row.legalBalls,
      isCompleted: row.isCompleted,
    })),
    activeInningsId: activeInnings?.id ?? null,
    deliveries: deliveryRows.map(
      (row): ScorerDeliveryDto => ({
        id: row.id,
        clientEventId: row.clientEventId,
        sequenceNumber: row.sequenceNumber,
        overNumber: row.overNumber,
        ballInOver: row.ballInOver,
        strikerSquadId: row.strikerSquadId,
        nonStrikerSquadId: row.nonStrikerSquadId,
        bowlerSquadId: row.bowlerSquadId,
        runsBatter: row.runsBatter,
        runsExtras: row.runsExtras,
        extraType: row.extraType,
        wicketType: row.wicketType,
        dismissedSquadId: row.dismissedSquadId,
        fielderSquadId: row.fielderSquadId,
        isLegalDelivery: row.isLegalDelivery,
      }),
    ),
  };
}

export async function syncDeliveries(
  matchId: string,
  inningsId: string,
  callerUserId: string,
  input: SyncDeliveriesInput,
): Promise<SyncDeliveriesResultDto> {
  const { match, inningsRow } = await loadMatchAndInnings(matchId, inningsId);
  await requireTeamRole(match.teamId, callerUserId, ['coach', 'scorer']);

  if (match.status !== 'live') {
    throw new AppError('CONFLICT', 'Match must be live to record deliveries', 422);
  }
  if (inningsRow.isCompleted) {
    throw new AppError('CONFLICT', 'Innings is already completed', 422);
  }

  const allSquadIds = input.deliveries.flatMap((d) => [
    d.strikerSquadId,
    d.nonStrikerSquadId,
    d.bowlerSquadId,
    d.dismissedSquadId,
    d.fielderSquadId,
  ]);
  await verifySquadMembersBelongToMatch(matchId, allSquadIds);

  const battingSquadRows = await db
    .select({ id: matchSquads.id })
    .from(matchSquads)
    .where(and(eq(matchSquads.matchId, matchId), eq(matchSquads.side, inningsRow.battingSide)));

  return db.transaction(async (tx) => {
    const incomingIds = input.deliveries.map((d) => d.clientEventId);
    const existingRows = await tx
      .select({ clientEventId: deliveries.clientEventId })
      .from(deliveries)
      .where(inArray(deliveries.clientEventId, incomingIds));
    const existingIdSet = new Set(existingRows.map((row) => row.clientEventId));

    const newDeliveries = input.deliveries
      .filter((d) => !existingIdSet.has(d.clientEventId))
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber);

    let inserted: Array<{ clientEventId: string }> = [];
    if (newDeliveries.length > 0) {
      const [latestRow] = await tx
        .select({ sequenceNumber: deliveries.sequenceNumber })
        .from(deliveries)
        .where(eq(deliveries.inningsId, inningsId))
        .orderBy(desc(deliveries.sequenceNumber))
        .limit(1);
      const baseSeq = latestRow?.sequenceNumber ?? 0;

      inserted = await tx
        .insert(deliveries)
        .values(
          newDeliveries.map((d, index) => ({
            inningsId,
            clientEventId: d.clientEventId,
            sequenceNumber: baseSeq + index + 1,
            overNumber: d.overNumber,
            ballInOver: d.ballInOver,
            strikerSquadId: d.strikerSquadId,
            nonStrikerSquadId: d.nonStrikerSquadId,
            bowlerSquadId: d.bowlerSquadId,
            runsBatter: d.runsBatter,
            runsExtras: d.runsExtras,
            extraType: d.extraType,
            wicketType: d.wicketType,
            dismissedSquadId: d.dismissedSquadId,
            fielderSquadId: d.fielderSquadId,
            isLegalDelivery: isLegalDelivery(d.extraType),
          })),
        )
        .onConflictDoNothing({ target: deliveries.clientEventId })
        .returning({ clientEventId: deliveries.clientEventId });
    }

    const activeRows = await tx
      .select({
        runsBatter: deliveries.runsBatter,
        runsExtras: deliveries.runsExtras,
        isLegalDelivery: deliveries.isLegalDelivery,
        wicketType: deliveries.wicketType,
      })
      .from(deliveries)
      .where(and(eq(deliveries.inningsId, inningsId), eq(deliveries.isDeleted, false)));

    let targetRuns: number | undefined;
    if (inningsRow.inningsNumber === 2) {
      const [firstInnings] = await tx
        .select({ totalRuns: innings.totalRuns })
        .from(innings)
        .where(and(eq(innings.matchId, matchId), eq(innings.inningsNumber, 1)))
        .limit(1);
      if (firstInnings) {
        targetRuns = firstInnings.totalRuns + 1;
      }
    }

    const totals = computeInningsTotals(
      activeRows,
      match.oversLimit,
      battingSquadRows.length,
      targetRuns,
    );

    await tx
      .update(innings)
      .set({
        totalRuns: totals.totalRuns,
        totalWickets: totals.totalWickets,
        legalBalls: totals.legalBalls,
        isCompleted: totals.isCompleted,
        updatedAt: new Date(),
      })
      .where(eq(innings.id, inningsId));

    let nextMatchStatus = match.status;
    if (inningsRow.inningsNumber === 2 && totals.isCompleted) {
      await tx
        .update(matches)
        .set({ status: 'completed', endedBy: callerUserId, updatedAt: new Date() })
        .where(eq(matches.id, matchId));
      nextMatchStatus = 'completed';
    }

    return {
      syncedIds: inserted.map((row) => row.clientEventId),
      inningsTotals: totals,
      matchStatus: nextMatchStatus,
    };
  });
}

export async function undoLastDelivery(
  matchId: string,
  inningsId: string,
  callerUserId: string,
): Promise<UndoDeliveryResultDto> {
  const { match, inningsRow } = await loadMatchAndInnings(matchId, inningsId);
  await requireTeamRole(match.teamId, callerUserId, ['coach', 'scorer']);

  if (match.status !== 'live') {
    throw new AppError('CONFLICT', 'Can only undo deliveries in a live match', 422);
  }

  const battingSquadRows = await db
    .select({ id: matchSquads.id })
    .from(matchSquads)
    .where(and(eq(matchSquads.matchId, matchId), eq(matchSquads.side, inningsRow.battingSide)));

  return db.transaction(async (tx) => {
    const [latest] = await tx
      .select()
      .from(deliveries)
      .where(and(eq(deliveries.inningsId, inningsId), eq(deliveries.isDeleted, false)))
      .orderBy(desc(deliveries.sequenceNumber))
      .limit(1);

    if (!latest) {
      return {
        undoneClientEventId: null,
        inningsTotals: {
          totalRuns: inningsRow.totalRuns,
          totalWickets: inningsRow.totalWickets,
          legalBalls: inningsRow.legalBalls,
          isCompleted: inningsRow.isCompleted,
        },
      };
    }

    await tx
      .update(deliveries)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(eq(deliveries.id, latest.id));

    const activeRows = await tx
      .select({
        runsBatter: deliveries.runsBatter,
        runsExtras: deliveries.runsExtras,
        isLegalDelivery: deliveries.isLegalDelivery,
        wicketType: deliveries.wicketType,
      })
      .from(deliveries)
      .where(and(eq(deliveries.inningsId, inningsId), eq(deliveries.isDeleted, false)));

    let targetRuns: number | undefined;
    if (inningsRow.inningsNumber === 2) {
      const [firstInnings] = await tx
        .select({ totalRuns: innings.totalRuns })
        .from(innings)
        .where(and(eq(innings.matchId, matchId), eq(innings.inningsNumber, 1)))
        .limit(1);
      if (firstInnings) {
        targetRuns = firstInnings.totalRuns + 1;
      }
    }

    const totals = computeInningsTotals(
      activeRows,
      match.oversLimit,
      battingSquadRows.length,
      targetRuns,
    );

    await tx
      .update(innings)
      .set({
        totalRuns: totals.totalRuns,
        totalWickets: totals.totalWickets,
        legalBalls: totals.legalBalls,
        isCompleted: totals.isCompleted,
        updatedAt: new Date(),
      })
      .where(eq(innings.id, inningsId));

    return {
      undoneClientEventId: latest.clientEventId,
      inningsTotals: totals,
    };
  });
}

export async function completeInnings(
  matchId: string,
  inningsId: string,
  callerUserId: string,
): Promise<{ inningsTotals: InningsTotalsDto; matchStatus: 'live' | 'completed' }> {
  const { match, inningsRow } = await loadMatchAndInnings(matchId, inningsId);
  await requireTeamRole(match.teamId, callerUserId, ['coach', 'scorer']);

  if (match.status !== 'live') {
    throw new AppError('CONFLICT', 'Match must be live to complete an innings', 422);
  }

  return db.transaction(async (tx) => {
    await tx
      .update(innings)
      .set({ isCompleted: true, updatedAt: new Date() })
      .where(eq(innings.id, inningsId));

    let nextMatchStatus: 'live' | 'completed' = 'live';
    if (inningsRow.inningsNumber === 2) {
      await tx
        .update(matches)
        .set({ status: 'completed', endedBy: callerUserId, updatedAt: new Date() })
        .where(eq(matches.id, matchId));
      nextMatchStatus = 'completed';
    }

    return {
      inningsTotals: {
        totalRuns: inningsRow.totalRuns,
        totalWickets: inningsRow.totalWickets,
        legalBalls: inningsRow.legalBalls,
        isCompleted: true,
      },
      matchStatus: nextMatchStatus,
    };
  });
}

export async function updateLastDelivery(
  matchId: string,
  inningsId: string,
  callerUserId: string,
  input: UpdateLastDeliveryInput,
): Promise<InningsTotalsDto> {
  const { match, inningsRow } = await loadMatchAndInnings(matchId, inningsId);
  await requireTeamRole(match.teamId, callerUserId, ['coach']);

  if (match.status !== 'live' && match.status !== 'completed') {
    throw new AppError(
      'CONFLICT',
      'Last delivery can only be edited on live or completed matches',
      422,
    );
  }

  await verifySquadMembersBelongToMatch(matchId, [
    input.strikerSquadId,
    input.nonStrikerSquadId,
    input.bowlerSquadId,
    input.dismissedSquadId,
    input.fielderSquadId,
  ]);

  const battingSquadRows = await db
    .select({ id: matchSquads.id })
    .from(matchSquads)
    .where(and(eq(matchSquads.matchId, matchId), eq(matchSquads.side, inningsRow.battingSide)));

  return db.transaction(async (tx) => {
    const [latest] = await tx
      .select()
      .from(deliveries)
      .where(and(eq(deliveries.inningsId, inningsId), eq(deliveries.isDeleted, false)))
      .orderBy(desc(deliveries.sequenceNumber))
      .limit(1);

    if (!latest) {
      throw new AppError('NOT_FOUND', 'No active delivery found to edit', 404);
    }

    await tx
      .update(deliveries)
      .set({
        strikerSquadId: input.strikerSquadId,
        nonStrikerSquadId: input.nonStrikerSquadId,
        bowlerSquadId: input.bowlerSquadId,
        runsBatter: input.runsBatter,
        runsExtras: input.runsExtras,
        extraType: input.extraType,
        wicketType: input.wicketType,
        dismissedSquadId: input.dismissedSquadId,
        fielderSquadId: input.fielderSquadId,
        isLegalDelivery: isLegalDelivery(input.extraType),
        updatedAt: new Date(),
      })
      .where(eq(deliveries.id, latest.id));

    const activeRows = await tx
      .select({
        runsBatter: deliveries.runsBatter,
        runsExtras: deliveries.runsExtras,
        isLegalDelivery: deliveries.isLegalDelivery,
        wicketType: deliveries.wicketType,
      })
      .from(deliveries)
      .where(and(eq(deliveries.inningsId, inningsId), eq(deliveries.isDeleted, false)));

    let targetRuns: number | undefined;
    if (inningsRow.inningsNumber === 2) {
      const [firstInnings] = await tx
        .select({ totalRuns: innings.totalRuns })
        .from(innings)
        .where(and(eq(innings.matchId, matchId), eq(innings.inningsNumber, 1)))
        .limit(1);
      if (firstInnings) {
        targetRuns = firstInnings.totalRuns + 1;
      }
    }

    const totals = computeInningsTotals(
      activeRows,
      match.oversLimit,
      battingSquadRows.length,
      targetRuns,
    );

    await tx
      .update(innings)
      .set({
        totalRuns: totals.totalRuns,
        totalWickets: totals.totalWickets,
        legalBalls: totals.legalBalls,
        isCompleted: totals.isCompleted,
        updatedAt: new Date(),
      })
      .where(eq(innings.id, inningsId));

    return totals;
  });
}
