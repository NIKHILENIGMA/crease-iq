import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm';
import { db } from '@/db';
import {
  deliveries,
  innings,
  matches,
  matchPhases,
  matchSquads,
  playerProfiles,
} from '@/db/schema';
import { AppError } from '@/lib/http/envelope';
import { formatOvers } from '@/lib/services/scoreboard.service';
import { requireTeamRole } from '@/lib/services/team.service';
import type {
  AnalyticsBattingPhaseDto,
  AnalyticsBowlingPhaseDto,
  AnalyticsDismissalsDto,
  AnalyticsOverviewDto,
  AnalyticsOverviewQuery,
  AnalyticsTrendsDto,
  AnalyticsTrendsQuery,
  PlayerFormPointDto,
  RunRateWormPointDto,
} from '@/lib/validators/analytics';
import type { MatchStatus, MatchType } from '@/lib/validators/matches';
import { type ExtraType, isCountedWicket, type WicketType } from '@/lib/validators/scoring';

export interface AnalyticsMatchRecord {
  id: string;
  title: string;
  matchType: MatchType;
  opponentName: string | null;
  oversLimit: number;
  status: MatchStatus;
  matchDate: string;
}

export interface AnalyticsPhaseRecord {
  matchId: string;
  name: string;
  startOver: number;
  endOver: number;
  sortOrder: number;
}

export interface AnalyticsSquadRecord {
  id: string;
  matchId: string;
  playerProfileId: string | null;
}

export interface AnalyticsInningsRecord {
  id: string;
  matchId: string;
  inningsNumber: number;
}

export interface AnalyticsDeliveryRecord {
  inningsId: string;
  overNumber: number;
  strikerSquadId: string;
  nonStrikerSquadId: string;
  bowlerSquadId: string;
  runsBatter: number;
  runsExtras: number;
  extraType: ExtraType;
  wicketType: WicketType;
  dismissedSquadId: string | null;
  fielderSquadId: string | null;
  isLegalDelivery: boolean;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function resolvePhaseForBall(
  matchPhasesList: AnalyticsPhaseRecord[],
  overNumber: number,
): { key: string; label: string } {
  const matched = matchPhasesList.find(
    (phase) => overNumber >= phase.startOver && overNumber <= phase.endOver,
  );
  if (!matched) {
    return { key: 'unassigned', label: 'Other' };
  }
  const trimmed = matched.name.trim();
  return { key: trimmed.toLowerCase(), label: trimmed };
}

export function computeAnalyticsOverviewFromData(params: {
  matchList: AnalyticsMatchRecord[];
  phaseList: AnalyticsPhaseRecord[];
  squadList: AnalyticsSquadRecord[];
  inningsList: AnalyticsInningsRecord[];
  deliveryList: AnalyticsDeliveryRecord[];
  effectivePlayerProfileId: string | null;
}): Pick<AnalyticsOverviewDto, 'matchCount' | 'batting' | 'bowling' | 'fielding'> {
  const { matchList, phaseList, squadList, inningsList, deliveryList, effectivePlayerProfileId } =
    params;

  const targetSquadIds = new Set<string>();
  for (const sq of squadList) {
    if (effectivePlayerProfileId !== null) {
      if (sq.playerProfileId === effectivePlayerProfileId) {
        targetSquadIds.add(sq.id);
      }
    } else if (sq.playerProfileId !== null) {
      targetSquadIds.add(sq.id);
    }
  }

  const inningsToMatch = new Map<string, string>();
  for (const inn of inningsList) {
    inningsToMatch.set(inn.id, inn.matchId);
  }

  const phasesByMatch = new Map<string, AnalyticsPhaseRecord[]>();
  for (const phase of phaseList) {
    const list = phasesByMatch.get(phase.matchId) ?? [];
    list.push(phase);
    phasesByMatch.set(phase.matchId, list);
  }

  let battingRuns = 0;
  let battingBallsFaced = 0;
  let fours = 0;
  let sixes = 0;
  let battingDots = 0;
  const battingAppearances = new Set<string>();
  const dismissedAppearances = new Set<string>();
  const dismissals: AnalyticsDismissalsDto = {
    caught: 0,
    bowled: 0,
    lbw: 0,
    runOut: 0,
    stumped: 0,
    hitWicket: 0,
  };

  let bowlingLegalBalls = 0;
  let bowlingRunsConceded = 0;
  let bowlingWickets = 0;
  let bowlingDots = 0;
  let wides = 0;
  let noBalls = 0;

  let catches = 0;
  let runOuts = 0;
  let stumpings = 0;

  const battingPhaseAcc = new Map<string, { label: string; runs: number; balls: number }>();
  const bowlingPhaseAcc = new Map<
    string,
    { label: string; legalBalls: number; runs: number; wickets: number }
  >();

  for (const ball of deliveryList) {
    const matchId = inningsToMatch.get(ball.inningsId);
    if (!matchId) continue;
    const matchPhasesList = phasesByMatch.get(matchId) ?? [];
    const phase = resolvePhaseForBall(matchPhasesList, ball.overNumber);

    // Batting
    if (targetSquadIds.has(ball.strikerSquadId)) {
      battingAppearances.add(`${ball.inningsId}:${ball.strikerSquadId}`);
      battingRuns += ball.runsBatter;
      if (ball.extraType !== 'wide') {
        battingBallsFaced += 1;
        if (ball.runsBatter === 0) battingDots += 1;

        const bp = battingPhaseAcc.get(phase.key) ?? { label: phase.label, runs: 0, balls: 0 };
        bp.runs += ball.runsBatter;
        bp.balls += 1;
        battingPhaseAcc.set(phase.key, bp);
      } else if (ball.runsBatter > 0) {
        const bp = battingPhaseAcc.get(phase.key) ?? { label: phase.label, runs: 0, balls: 0 };
        bp.runs += ball.runsBatter;
        battingPhaseAcc.set(phase.key, bp);
      }

      if (ball.runsBatter === 4) fours += 1;
      if (ball.runsBatter === 6) sixes += 1;
    }

    if (targetSquadIds.has(ball.nonStrikerSquadId)) {
      battingAppearances.add(`${ball.inningsId}:${ball.nonStrikerSquadId}`);
    }

    if (
      ball.dismissedSquadId &&
      targetSquadIds.has(ball.dismissedSquadId) &&
      isCountedWicket(ball.wicketType)
    ) {
      dismissedAppearances.add(`${ball.inningsId}:${ball.dismissedSquadId}`);
      if (ball.wicketType === 'caught') dismissals.caught += 1;
      if (ball.wicketType === 'bowled') dismissals.bowled += 1;
      if (ball.wicketType === 'lbw') dismissals.lbw += 1;
      if (ball.wicketType === 'run_out') dismissals.runOut += 1;
      if (ball.wicketType === 'stumped') dismissals.stumped += 1;
      if (ball.wicketType === 'hit_wicket') dismissals.hitWicket += 1;
    }

    // Bowling
    if (targetSquadIds.has(ball.bowlerSquadId)) {
      const bowlerRuns =
        ball.extraType === 'bye' || ball.extraType === 'leg_bye'
          ? 0
          : ball.runsBatter + ball.runsExtras;

      if (ball.isLegalDelivery) {
        bowlingLegalBalls += 1;
        if (bowlerRuns === 0) bowlingDots += 1;
      }
      bowlingRunsConceded += bowlerRuns;

      const isBowlerWicket = isCountedWicket(ball.wicketType) && ball.wicketType !== 'run_out';
      if (isBowlerWicket) bowlingWickets += 1;
      if (ball.extraType === 'wide') wides += ball.runsExtras;
      if (ball.extraType === 'no_ball') noBalls += 1;

      const bwp = bowlingPhaseAcc.get(phase.key) ?? {
        label: phase.label,
        legalBalls: 0,
        runs: 0,
        wickets: 0,
      };
      if (ball.isLegalDelivery) bwp.legalBalls += 1;
      bwp.runs += bowlerRuns;
      if (isBowlerWicket) bwp.wickets += 1;
      bowlingPhaseAcc.set(phase.key, bwp);
    }

    // Fielding
    if (ball.fielderSquadId && targetSquadIds.has(ball.fielderSquadId)) {
      if (ball.wicketType === 'caught') catches += 1;
      if (ball.wicketType === 'run_out') runOuts += 1;
      if (ball.wicketType === 'stumped') stumpings += 1;
    }
  }

  const inningsCount = battingAppearances.size;
  const totalDismissals = dismissedAppearances.size;
  const notOuts = Math.max(0, inningsCount - totalDismissals);
  const average =
    totalDismissals > 0
      ? round2(battingRuns / totalDismissals)
      : inningsCount > 0
        ? battingRuns
        : 0;
  const strikeRate = battingBallsFaced > 0 ? round2((battingRuns / battingBallsFaced) * 100) : 0;
  const boundaryRuns = fours * 4 + sixes * 6;
  const boundaryPct = battingRuns > 0 ? round2((boundaryRuns / battingRuns) * 100) : 0;
  const battingDotPct = battingBallsFaced > 0 ? round2((battingDots / battingBallsFaced) * 100) : 0;

  const battingByPhase: AnalyticsBattingPhaseDto[] = Array.from(battingPhaseAcc.values()).map(
    (entry) => ({
      phaseName: entry.label,
      runs: entry.runs,
      balls: entry.balls,
      strikeRate: entry.balls > 0 ? round2((entry.runs / entry.balls) * 100) : 0,
    }),
  );

  const economy = bowlingLegalBalls > 0 ? round2((bowlingRunsConceded / bowlingLegalBalls) * 6) : 0;
  const bowlingDotPct = bowlingLegalBalls > 0 ? round2((bowlingDots / bowlingLegalBalls) * 100) : 0;

  const bowlingByPhase: AnalyticsBowlingPhaseDto[] = Array.from(bowlingPhaseAcc.values()).map(
    (entry) => ({
      phaseName: entry.label,
      overs: formatOvers(entry.legalBalls),
      runs: entry.runs,
      wickets: entry.wickets,
      economy: entry.legalBalls > 0 ? round2((entry.runs / entry.legalBalls) * 6) : 0,
    }),
  );

  return {
    matchCount: matchList.length,
    batting: {
      runs: battingRuns,
      innings: inningsCount,
      notOuts,
      average,
      strikeRate,
      boundaryPct,
      dotBallPct: battingDotPct,
      fours,
      sixes,
      dismissals,
      byPhase: battingByPhase,
    },
    bowling: {
      overs: formatOvers(bowlingLegalBalls),
      legalBalls: bowlingLegalBalls,
      wickets: bowlingWickets,
      runsConceded: bowlingRunsConceded,
      economy,
      dotBallPct: bowlingDotPct,
      extras: { wides, noBalls },
      byPhase: bowlingByPhase,
    },
    fielding: {
      catches,
      runOuts,
      stumpings,
    },
  };
}

export function computeRunRateWorm(
  matchInnings: AnalyticsInningsRecord[],
  matchDeliveries: AnalyticsDeliveryRecord[],
): RunRateWormPointDto[] {
  const inn1 = matchInnings.find((i) => i.inningsNumber === 1);
  const inn2 = matchInnings.find((i) => i.inningsNumber === 2);

  const summarizeInningsByOver = (inningsId: string | undefined) => {
    const map = new Map<number, { score: number; legalBalls: number }>();
    if (!inningsId) return map;

    const overBuckets = new Map<number, { runs: number; legalBalls: number }>();
    let maxOver = 0;
    for (const ball of matchDeliveries) {
      if (ball.inningsId !== inningsId) continue;
      maxOver = Math.max(maxOver, ball.overNumber);
      const bucket = overBuckets.get(ball.overNumber) ?? { runs: 0, legalBalls: 0 };
      bucket.runs += ball.runsBatter + ball.runsExtras;
      if (ball.isLegalDelivery) bucket.legalBalls += 1;
      overBuckets.set(ball.overNumber, bucket);
    }

    let cumRuns = 0;
    let cumLegalBalls = 0;
    for (let over = 1; over <= maxOver; over++) {
      const bucket = overBuckets.get(over) ?? { runs: 0, legalBalls: 0 };
      cumRuns += bucket.runs;
      cumLegalBalls += bucket.legalBalls;
      map.set(over, { score: cumRuns, legalBalls: cumLegalBalls });
    }
    return map;
  };

  const inn1Map = summarizeInningsByOver(inn1?.id);
  const inn2Map = summarizeInningsByOver(inn2?.id);

  const maxOver = Math.max(0, ...Array.from(inn1Map.keys()), ...Array.from(inn2Map.keys()));
  if (maxOver === 0) return [];

  const points: RunRateWormPointDto[] = [];
  for (let over = 1; over <= maxOver; over++) {
    const o1 = inn1Map.get(over);
    const o2 = inn2Map.get(over);
    points.push({
      overNumber: over,
      innings1Score: o1 ? o1.score : null,
      innings2Score: o2 ? o2.score : null,
      innings1RunRate:
        o1 && o1.legalBalls > 0 ? round2((o1.score / o1.legalBalls) * 6) : o1 ? 0 : null,
      innings2RunRate:
        o2 && o2.legalBalls > 0 ? round2((o2.score / o2.legalBalls) * 6) : o2 ? 0 : null,
    });
  }
  return points;
}

export function computePlayerForm(params: {
  orderedMatches: AnalyticsMatchRecord[];
  squadList: AnalyticsSquadRecord[];
  inningsList: AnalyticsInningsRecord[];
  deliveryList: AnalyticsDeliveryRecord[];
  effectivePlayerProfileId: string | null;
  lastN: number;
}): PlayerFormPointDto[] {
  const { orderedMatches, squadList, inningsList, deliveryList, effectivePlayerProfileId, lastN } =
    params;

  const recentMatches = orderedMatches.slice(0, lastN).reverse();
  return recentMatches.map((match) => {
    const matchInnings = inningsList.filter((i) => i.matchId === match.id);
    const matchInningsIds = new Set(matchInnings.map((i) => i.id));
    const matchSquadsForMatch = squadList.filter((s) => s.matchId === match.id);
    const matchDeliveries = deliveryList.filter((d) => matchInningsIds.has(d.inningsId));

    const stats = computeAnalyticsOverviewFromData({
      matchList: [match],
      phaseList: [],
      squadList: matchSquadsForMatch,
      inningsList: matchInnings,
      deliveryList: matchDeliveries,
      effectivePlayerProfileId,
    });

    return {
      matchId: match.id,
      matchTitle: match.title,
      matchDate: match.matchDate,
      opponent: match.matchType === 'external' ? (match.opponentName ?? 'Opponent') : 'Intra-Squad',
      runsScored: stats.batting.runs,
      ballsFaced: stats.batting.byPhase.reduce((acc, p) => acc + p.balls, 0),
      wicketsTaken: stats.bowling.wickets,
      economy: stats.bowling.economy,
    };
  });
}

async function resolveTeamAnalyticsAccess(
  teamId: string,
  callerUserId: string,
  requestedPlayerId?: string,
) {
  const role = await requireTeamRole(teamId, callerUserId, ['coach', 'scorer', 'player']);

  if (role !== 'coach') {
    const [profileRow] = await db
      .select({ id: playerProfiles.id })
      .from(playerProfiles)
      .where(and(eq(playerProfiles.teamId, teamId), eq(playerProfiles.userId, callerUserId)))
      .limit(1);

    return {
      role,
      isFilteredForPlayer: true,
      effectivePlayerProfileId: profileRow?.id ?? null,
    };
  }

  return {
    role,
    isFilteredForPlayer: false,
    effectivePlayerProfileId: requestedPlayerId ?? null,
  };
}

async function loadTeamMatchDatasets(teamId: string, matchIds: string[]) {
  if (matchIds.length === 0) {
    return {
      phaseList: [] as AnalyticsPhaseRecord[],
      squadList: [] as AnalyticsSquadRecord[],
      inningsList: [] as AnalyticsInningsRecord[],
      deliveryList: [] as AnalyticsDeliveryRecord[],
    };
  }

  const [phaseList, squadList, inningsList] = await Promise.all([
    db
      .select({
        matchId: matchPhases.matchId,
        name: matchPhases.name,
        startOver: matchPhases.startOver,
        endOver: matchPhases.endOver,
        sortOrder: matchPhases.sortOrder,
      })
      .from(matchPhases)
      .where(inArray(matchPhases.matchId, matchIds))
      .orderBy(asc(matchPhases.sortOrder)),
    db
      .select({
        id: matchSquads.id,
        matchId: matchSquads.matchId,
        playerProfileId: matchSquads.playerProfileId,
      })
      .from(matchSquads)
      .where(inArray(matchSquads.matchId, matchIds)),
    db
      .select({
        id: innings.id,
        matchId: innings.matchId,
        inningsNumber: innings.inningsNumber,
      })
      .from(innings)
      .where(inArray(innings.matchId, matchIds))
      .orderBy(asc(innings.inningsNumber)),
  ]);

  const inningsIds = inningsList.map((row) => row.id);
  const deliveryList =
    inningsIds.length > 0
      ? await db
          .select({
            inningsId: deliveries.inningsId,
            overNumber: deliveries.overNumber,
            strikerSquadId: deliveries.strikerSquadId,
            nonStrikerSquadId: deliveries.nonStrikerSquadId,
            bowlerSquadId: deliveries.bowlerSquadId,
            runsBatter: deliveries.runsBatter,
            runsExtras: deliveries.runsExtras,
            extraType: deliveries.extraType,
            wicketType: deliveries.wicketType,
            dismissedSquadId: deliveries.dismissedSquadId,
            fielderSquadId: deliveries.fielderSquadId,
            isLegalDelivery: deliveries.isLegalDelivery,
          })
          .from(deliveries)
          .where(and(inArray(deliveries.inningsId, inningsIds), eq(deliveries.isDeleted, false)))
          .orderBy(asc(deliveries.sequenceNumber))
      : [];

  void teamId;
  return { phaseList, squadList, inningsList, deliveryList };
}

export async function getAnalyticsOverview(
  teamId: string,
  callerUserId: string,
  query: AnalyticsOverviewQuery,
): Promise<AnalyticsOverviewDto> {
  const access = await resolveTeamAnalyticsAccess(teamId, callerUserId, query.playerId);

  const allTeamMatches = await db
    .select({
      id: matches.id,
      title: matches.title,
      matchType: matches.matchType,
      opponentName: matches.opponentName,
      oversLimit: matches.oversLimit,
      status: matches.status,
      matchDate: matches.matchDate,
    })
    .from(matches)
    .where(and(eq(matches.teamId, teamId), isNull(matches.deletedAt)))
    .orderBy(desc(matches.matchDate), desc(matches.createdAt));

  const availableMatches = allTeamMatches.filter(
    (m) => m.status === 'completed' || m.status === 'live',
  );

  let filteredMatches: AnalyticsMatchRecord[];
  if (query.matchId) {
    const exact = allTeamMatches.find((m) => m.id === query.matchId);
    if (!exact) {
      throw new AppError('NOT_FOUND', 'Match not found for this team', 404);
    }
    filteredMatches = [exact];
  } else {
    filteredMatches = availableMatches.filter((m) => {
      if (query.from && m.matchDate < query.from) return false;
      if (query.to && m.matchDate > query.to) return false;
      return true;
    });
  }

  const [availablePlayers, dataset] = await Promise.all([
    access.role === 'coach'
      ? db
          .select({
            playerProfileId: playerProfiles.id,
            displayName: playerProfiles.displayName,
          })
          .from(playerProfiles)
          .where(and(eq(playerProfiles.teamId, teamId), eq(playerProfiles.isActive, true)))
          .orderBy(asc(playerProfiles.displayName))
      : Promise.resolve([]),
    loadTeamMatchDatasets(
      teamId,
      filteredMatches.map((m) => m.id),
    ),
  ]);

  const aggregated = computeAnalyticsOverviewFromData({
    matchList: filteredMatches,
    phaseList: dataset.phaseList,
    squadList: dataset.squadList,
    inningsList: dataset.inningsList,
    deliveryList: dataset.deliveryList,
    effectivePlayerProfileId: access.effectivePlayerProfileId,
  });

  return {
    role: access.role,
    isFilteredForPlayer: access.isFilteredForPlayer,
    effectivePlayerProfileId: access.effectivePlayerProfileId,
    matchCount: aggregated.matchCount,
    batting: aggregated.batting,
    bowling: aggregated.bowling,
    fielding: aggregated.fielding,
    availablePlayers,
    availableMatches: availableMatches.map((m) => ({
      id: m.id,
      title: m.title,
      matchDate: m.matchDate,
      status: m.status,
      oversLimit: m.oversLimit,
    })),
  };
}

export async function getAnalyticsTrends(
  teamId: string,
  callerUserId: string,
  query: AnalyticsTrendsQuery,
): Promise<AnalyticsTrendsDto> {
  const access = await resolveTeamAnalyticsAccess(teamId, callerUserId, query.playerId);

  const allTeamMatches = await db
    .select({
      id: matches.id,
      title: matches.title,
      matchType: matches.matchType,
      opponentName: matches.opponentName,
      oversLimit: matches.oversLimit,
      status: matches.status,
      matchDate: matches.matchDate,
    })
    .from(matches)
    .where(and(eq(matches.teamId, teamId), isNull(matches.deletedAt)))
    .orderBy(desc(matches.matchDate), desc(matches.createdAt));

  const eligibleMatches = allTeamMatches.filter(
    (m) => m.status === 'completed' || m.status === 'live',
  );

  const selectedMatchId: string | null = query.matchId ?? eligibleMatches[0]?.id ?? null;
  if (query.matchId) {
    const exists = allTeamMatches.some((m) => m.id === query.matchId);
    if (!exists) {
      throw new AppError('NOT_FOUND', 'Match not found for this team', 404);
    }
  }

  const formMatches = eligibleMatches.slice(0, query.lastN);
  const neededMatchIds = Array.from(
    new Set([...formMatches.map((m) => m.id), ...(selectedMatchId ? [selectedMatchId] : [])]),
  );

  const dataset = await loadTeamMatchDatasets(teamId, neededMatchIds);

  const runRateWorm = selectedMatchId
    ? computeRunRateWorm(
        dataset.inningsList.filter((i) => i.matchId === selectedMatchId),
        dataset.deliveryList,
      )
    : [];

  const playerForm = computePlayerForm({
    orderedMatches: eligibleMatches,
    squadList: dataset.squadList,
    inningsList: dataset.inningsList,
    deliveryList: dataset.deliveryList,
    effectivePlayerProfileId: access.effectivePlayerProfileId,
    lastN: query.lastN,
  });

  return {
    role: access.role,
    isFilteredForPlayer: access.isFilteredForPlayer,
    effectivePlayerProfileId: access.effectivePlayerProfileId,
    selectedMatchId,
    runRateWorm,
    playerForm,
  };
}
