import { and, asc, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { deliveries, innings, matches, matchSquads, playerProfiles } from '@/db/schema';
import { AppError } from '@/lib/http/envelope';
import { requireTeamRole } from '@/lib/services/team.service';
import type { InningsSide, MatchStatus, MatchType } from '@/lib/validators/matches';
import type {
  LiveBatterLineDto,
  LiveBowlerLineDto,
  LiveInningsSummaryDto,
  LiveScoreboardDto,
  MatchScorecardDto,
  RecentBallOutcomeDto,
  ScorecardBattingLineDto,
  ScorecardBowlingLineDto,
  ScorecardExtrasDto,
  ScorecardFieldingLineDto,
  ScorecardInningsDto,
} from '@/lib/validators/scoreboard';
import { type ExtraType, isCountedWicket, type WicketType } from '@/lib/validators/scoring';
import type { TeamRole } from '@/lib/validators/teams';

interface SquadMemberRecord {
  id: string;
  side: InningsSide;
  playerProfileId: string | null;
  displayName: string;
}

interface DeliveryRecord {
  id: string;
  inningsId: string;
  sequenceNumber: number;
  overNumber: number;
  ballInOver: number;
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

interface InningsRecord {
  id: string;
  inningsNumber: number;
  battingSide: InningsSide;
  bowlingSide: InningsSide;
  totalRuns: number;
  totalWickets: number;
  legalBalls: number;
  isCompleted: boolean;
}

export function formatOvers(legalBalls: number): string {
  const completedOvers = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${completedOvers}.${balls}`;
}

export function formatRunRate(totalRuns: number, legalBalls: number): string {
  if (legalBalls <= 0) return '0.00';
  return ((totalRuns / legalBalls) * 6).toFixed(2);
}

export function formatStrikeRate(runs: number, ballsFaced: number): string {
  if (ballsFaced <= 0) return '0.00';
  return ((runs / ballsFaced) * 100).toFixed(2);
}

function getSideLabel(
  side: InningsSide,
  matchType: MatchType,
  opponentName: string | null,
): string {
  if (matchType === 'external') {
    if (side === 'home') return 'Home';
    return opponentName ?? 'Opponent';
  }
  return side === 'squad_a' ? 'Squad A' : 'Squad B';
}

export function computeMatchResultSummary(params: {
  status: MatchStatus;
  matchType: MatchType;
  opponentName: string | null;
  inningsList: InningsRecord[];
  squadCountBySide: Map<InningsSide, number>;
}): string | null {
  const { status, matchType, opponentName, inningsList, squadCountBySide } = params;
  if (status === 'abandoned') return 'Match abandoned';
  if (status !== 'completed') return null;

  const inn1 = inningsList.find((i) => i.inningsNumber === 1);
  const inn2 = inningsList.find((i) => i.inningsNumber === 2);
  if (!inn1 || !inn2) return 'Match completed';

  const inn1Label = getSideLabel(inn1.battingSide, matchType, opponentName);
  const inn2Label = getSideLabel(inn2.battingSide, matchType, opponentName);

  if (inn2.totalRuns > inn1.totalRuns) {
    const battingSquadCount = squadCountBySide.get(inn2.battingSide) ?? 11;
    const maxWickets = Math.max(1, battingSquadCount - 1);
    const wicketsRemaining = Math.max(1, maxWickets - inn2.totalWickets);
    return `${inn2Label} won by ${wicketsRemaining} ${wicketsRemaining === 1 ? 'wicket' : 'wickets'}`;
  }

  if (inn1.totalRuns > inn2.totalRuns) {
    const margin = inn1.totalRuns - inn2.totalRuns;
    return `${inn1Label} won by ${margin} ${margin === 1 ? 'run' : 'runs'}`;
  }

  return 'Match tied';
}

function buildRecentBallLabel(ball: DeliveryRecord): string {
  if (isCountedWicket(ball.wicketType)) {
    const total = ball.runsBatter + ball.runsExtras;
    return total > 0 ? `W+${total}` : 'W';
  }
  if (ball.wicketType === 'retired_hurt') {
    return 'RH';
  }
  if (ball.extraType === 'wide') {
    return ball.runsExtras > 1 ? `${ball.runsExtras}Wd` : 'Wd';
  }
  if (ball.extraType === 'no_ball') {
    return ball.runsBatter > 0 ? `${ball.runsBatter}+NB` : 'NB';
  }
  if (ball.extraType === 'bye') {
    return `${ball.runsExtras}B`;
  }
  if (ball.extraType === 'leg_bye') {
    return `${ball.runsExtras}LB`;
  }
  return String(ball.runsBatter);
}

function formatDismissalText(
  ball: DeliveryRecord,
  squadMap: Map<string, SquadMemberRecord>,
): string {
  const bowlerName = squadMap.get(ball.bowlerSquadId)?.displayName ?? 'Bowler';
  const fielderName = ball.fielderSquadId
    ? (squadMap.get(ball.fielderSquadId)?.displayName ?? 'Fielder')
    : null;

  switch (ball.wicketType) {
    case 'bowled':
      return `b ${bowlerName}`;
    case 'caught':
      return fielderName ? `c ${fielderName} b ${bowlerName}` : `c & b ${bowlerName}`;
    case 'lbw':
      return `lbw b ${bowlerName}`;
    case 'stumped':
      return fielderName ? `st ${fielderName} b ${bowlerName}` : `st b ${bowlerName}`;
    case 'run_out':
      return fielderName ? `run out (${fielderName})` : 'run out';
    case 'hit_wicket':
      return `hit wicket b ${bowlerName}`;
    case 'retired_hurt':
      return 'retired hurt';
    default:
      return 'not out';
  }
}

function filterLinesForPrivacy<T extends { playerProfileId: string | null }>(
  lines: T[],
  role: TeamRole,
  callerPlayerProfileId: string | null,
): T[] {
  if (role !== 'player') return lines;
  if (!callerPlayerProfileId) return [];
  return lines.filter(
    (line) => line.playerProfileId !== null && line.playerProfileId === callerPlayerProfileId,
  );
}

export function aggregateInningsScorecard(params: {
  inningsRow: InningsRecord;
  inningsDeliveries: DeliveryRecord[];
  squadMap: Map<string, SquadMemberRecord>;
  role: TeamRole;
  callerPlayerProfileId: string | null;
}): ScorecardInningsDto {
  const { inningsRow, inningsDeliveries, squadMap, role, callerPlayerProfileId } = params;

  const extras: ScorecardExtrasDto = {
    total: 0,
    wides: 0,
    noBalls: 0,
    byes: 0,
    legByes: 0,
  };

  interface BatterAcc {
    squadId: string;
    playerProfileId: string | null;
    displayName: string;
    runs: number;
    ballsFaced: number;
    fours: number;
    sixes: number;
    dismissalText: string;
    isOut: boolean;
    isRetiredHurt: boolean;
  }

  interface BowlerAcc {
    squadId: string;
    playerProfileId: string | null;
    displayName: string;
    legalBalls: number;
    runsConceded: number;
    wickets: number;
    wides: number;
    noBalls: number;
    overStats: Map<number, { legalBalls: number; runsConceded: number }>;
  }

  interface FielderAcc {
    squadId: string;
    playerProfileId: string | null;
    displayName: string;
    catches: number;
    runOuts: number;
    stumpings: number;
  }

  const batters = new Map<string, BatterAcc>();
  const bowlers = new Map<string, BowlerAcc>();
  const fielders = new Map<string, FielderAcc>();

  const ensureBatter = (squadId: string): BatterAcc => {
    const existing = batters.get(squadId);
    if (existing) return existing;
    const memberInfo = squadMap.get(squadId);
    const created: BatterAcc = {
      squadId,
      playerProfileId: memberInfo?.playerProfileId ?? null,
      displayName: memberInfo?.displayName ?? 'Unknown Batter',
      runs: 0,
      ballsFaced: 0,
      fours: 0,
      sixes: 0,
      dismissalText: 'not out',
      isOut: false,
      isRetiredHurt: false,
    };
    batters.set(squadId, created);
    return created;
  };

  const ensureBowler = (squadId: string): BowlerAcc => {
    const existing = bowlers.get(squadId);
    if (existing) return existing;
    const memberInfo = squadMap.get(squadId);
    const created: BowlerAcc = {
      squadId,
      playerProfileId: memberInfo?.playerProfileId ?? null,
      displayName: memberInfo?.displayName ?? 'Unknown Bowler',
      legalBalls: 0,
      runsConceded: 0,
      wickets: 0,
      wides: 0,
      noBalls: 0,
      overStats: new Map(),
    };
    bowlers.set(squadId, created);
    return created;
  };

  const ensureFielder = (squadId: string): FielderAcc => {
    const existing = fielders.get(squadId);
    if (existing) return existing;
    const memberInfo = squadMap.get(squadId);
    const created: FielderAcc = {
      squadId,
      playerProfileId: memberInfo?.playerProfileId ?? null,
      displayName: memberInfo?.displayName ?? 'Unknown Fielder',
      catches: 0,
      runOuts: 0,
      stumpings: 0,
    };
    fielders.set(squadId, created);
    return created;
  };

  for (const ball of inningsDeliveries) {
    // Extras aggregation
    if (ball.extraType === 'wide') extras.wides += ball.runsExtras;
    if (ball.extraType === 'no_ball') extras.noBalls += ball.runsExtras;
    if (ball.extraType === 'bye') extras.byes += ball.runsExtras;
    if (ball.extraType === 'leg_bye') extras.legByes += ball.runsExtras;
    extras.total += ball.runsExtras;

    // Batting aggregation
    const striker = ensureBatter(ball.strikerSquadId);
    ensureBatter(ball.nonStrikerSquadId);

    striker.runs += ball.runsBatter;
    if (ball.extraType !== 'wide') {
      striker.ballsFaced += 1;
    }
    if (ball.runsBatter === 4) striker.fours += 1;
    if (ball.runsBatter === 6) striker.sixes += 1;

    if (ball.wicketType !== 'none' && ball.dismissedSquadId) {
      const dismissed = ensureBatter(ball.dismissedSquadId);
      if (ball.wicketType === 'retired_hurt') {
        dismissed.isRetiredHurt = true;
        dismissed.dismissalText = 'retired hurt';
      } else {
        dismissed.isOut = true;
        dismissed.isRetiredHurt = false;
        dismissed.dismissalText = formatDismissalText(ball, squadMap);
      }
    }

    // Bowling aggregation (byes & leg-byes are not charged to the bowler)
    const bowler = ensureBowler(ball.bowlerSquadId);
    const bowlerRuns =
      ball.extraType === 'bye' || ball.extraType === 'leg_bye'
        ? 0
        : ball.runsBatter + ball.runsExtras;

    if (ball.isLegalDelivery) bowler.legalBalls += 1;
    bowler.runsConceded += bowlerRuns;
    if (isCountedWicket(ball.wicketType) && ball.wicketType !== 'run_out') {
      bowler.wickets += 1;
    }
    if (ball.extraType === 'wide') bowler.wides += ball.runsExtras;
    if (ball.extraType === 'no_ball') bowler.noBalls += 1;

    const overEntry = bowler.overStats.get(ball.overNumber) ?? { legalBalls: 0, runsConceded: 0 };
    if (ball.isLegalDelivery) overEntry.legalBalls += 1;
    overEntry.runsConceded += bowlerRuns;
    bowler.overStats.set(ball.overNumber, overEntry);

    // Fielding aggregation
    if (ball.fielderSquadId) {
      if (ball.wicketType === 'caught') {
        ensureFielder(ball.fielderSquadId).catches += 1;
      } else if (ball.wicketType === 'run_out') {
        ensureFielder(ball.fielderSquadId).runOuts += 1;
      } else if (ball.wicketType === 'stumped') {
        ensureFielder(ball.fielderSquadId).stumpings += 1;
      }
    }
  }

  const allBattingLines: ScorecardBattingLineDto[] = Array.from(batters.values()).map((b) => ({
    squadId: b.squadId,
    playerProfileId: b.playerProfileId,
    displayName: b.displayName,
    runs: b.runs,
    ballsFaced: b.ballsFaced,
    fours: b.fours,
    sixes: b.sixes,
    strikeRate: formatStrikeRate(b.runs, b.ballsFaced),
    dismissalText: b.dismissalText,
    isOut: b.isOut,
    isRetiredHurt: b.isRetiredHurt,
  }));

  const allBowlingLines: ScorecardBowlingLineDto[] = Array.from(bowlers.values()).map((bw) => {
    let maidens = 0;
    for (const over of bw.overStats.values()) {
      if (over.legalBalls === 6 && over.runsConceded === 0) {
        maidens += 1;
      }
    }
    return {
      squadId: bw.squadId,
      playerProfileId: bw.playerProfileId,
      displayName: bw.displayName,
      overs: formatOvers(bw.legalBalls),
      maidens,
      runsConceded: bw.runsConceded,
      wickets: bw.wickets,
      economy: formatRunRate(bw.runsConceded, bw.legalBalls),
      wides: bw.wides,
      noBalls: bw.noBalls,
    };
  });

  const allFieldingLines: ScorecardFieldingLineDto[] = Array.from(fielders.values());

  return {
    id: inningsRow.id,
    inningsNumber: inningsRow.inningsNumber,
    battingSide: inningsRow.battingSide,
    bowlingSide: inningsRow.bowlingSide,
    totalRuns: inningsRow.totalRuns,
    totalWickets: inningsRow.totalWickets,
    legalBalls: inningsRow.legalBalls,
    overs: formatOvers(inningsRow.legalBalls),
    runRate: formatRunRate(inningsRow.totalRuns, inningsRow.legalBalls),
    isCompleted: inningsRow.isCompleted,
    extras,
    battingLines: filterLinesForPrivacy(allBattingLines, role, callerPlayerProfileId),
    bowlingLines: filterLinesForPrivacy(allBowlingLines, role, callerPlayerProfileId),
    fieldingLines: filterLinesForPrivacy(allFieldingLines, role, callerPlayerProfileId),
  };
}

async function loadMatchScoreboardContext(matchId: string, callerUserId: string) {
  const [match] = await db.select().from(matches).where(eq(matches.id, matchId)).limit(1);
  if (!match) {
    throw new AppError('NOT_FOUND', 'Match not found', 404);
  }

  const role = await requireTeamRole(match.teamId, callerUserId, ['coach', 'scorer', 'player']);

  const [callerProfileRow] =
    role === 'player'
      ? await db
          .select({ id: playerProfiles.id })
          .from(playerProfiles)
          .where(
            and(eq(playerProfiles.teamId, match.teamId), eq(playerProfiles.userId, callerUserId)),
          )
          .limit(1)
      : [];

  const [squadRows, inningsRows] = await Promise.all([
    db
      .select({
        id: matchSquads.id,
        side: matchSquads.side,
        playerProfileId: matchSquads.playerProfileId,
        placeholderName: matchSquads.placeholderName,
        profileName: playerProfiles.displayName,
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

  const inningsIds = inningsRows.map((row) => row.id);
  const deliveryRows: DeliveryRecord[] =
    inningsIds.length > 0
      ? await db
          .select({
            id: deliveries.id,
            inningsId: deliveries.inningsId,
            sequenceNumber: deliveries.sequenceNumber,
            overNumber: deliveries.overNumber,
            ballInOver: deliveries.ballInOver,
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

  const squadMap = new Map<string, SquadMemberRecord>();
  const squadCountBySide = new Map<InningsSide, number>();
  for (const row of squadRows) {
    squadMap.set(row.id, {
      id: row.id,
      side: row.side,
      playerProfileId: row.playerProfileId,
      displayName: row.profileName ?? row.placeholderName ?? 'Player',
    });
    squadCountBySide.set(row.side, (squadCountBySide.get(row.side) ?? 0) + 1);
  }

  const deliveriesByInnings = new Map<string, DeliveryRecord[]>();
  for (const ball of deliveryRows) {
    const list = deliveriesByInnings.get(ball.inningsId) ?? [];
    list.push(ball);
    deliveriesByInnings.set(ball.inningsId, list);
  }

  return {
    match,
    role,
    callerPlayerProfileId: callerProfileRow?.id ?? null,
    inningsRows,
    squadMap,
    squadCountBySide,
    deliveriesByInnings,
  };
}

export async function getLiveScoreboard(
  matchId: string,
  callerUserId: string,
): Promise<LiveScoreboardDto> {
  const ctx = await loadMatchScoreboardContext(matchId, callerUserId);
  const { match, role, inningsRows, squadMap, squadCountBySide, deliveriesByInnings } = ctx;

  const inningsSummaries: LiveInningsSummaryDto[] = inningsRows.map((row) => ({
    id: row.id,
    inningsNumber: row.inningsNumber,
    battingSide: row.battingSide,
    bowlingSide: row.bowlingSide,
    totalRuns: row.totalRuns,
    totalWickets: row.totalWickets,
    legalBalls: row.legalBalls,
    overs: formatOvers(row.legalBalls),
    runRate: formatRunRate(row.totalRuns, row.legalBalls),
    isCompleted: row.isCompleted,
  }));

  const activeInnings =
    inningsRows.find((row) => !row.isCompleted) ?? inningsRows[inningsRows.length - 1] ?? null;

  const inn1 = inningsRows.find((row) => row.inningsNumber === 1) ?? null;
  const inn2 = inningsRows.find((row) => row.inningsNumber === 2) ?? null;
  const targetRuns =
    inn1 && inn2 && (inn1.isCompleted || activeInnings?.inningsNumber === 2)
      ? inn1.totalRuns + 1
      : null;

  let requiredRuns: number | null = null;
  let ballsRemaining: number | null = null;
  let requiredRunRate: string | null = null;

  if (targetRuns !== null && inn2 && !inn2.isCompleted && match.status === 'live') {
    requiredRuns = Math.max(0, targetRuns - inn2.totalRuns);
    ballsRemaining = Math.max(0, match.oversLimit * 6 - inn2.legalBalls);
    requiredRunRate = ballsRemaining > 0 ? ((requiredRuns / ballsRemaining) * 6).toFixed(2) : null;
  }

  const activeDeliveries = activeInnings ? (deliveriesByInnings.get(activeInnings.id) ?? []) : [];
  const recentBalls: RecentBallOutcomeDto[] = activeDeliveries.slice(-12).map((ball) => ({
    sequenceNumber: ball.sequenceNumber,
    overNumber: ball.overNumber,
    ballInOver: ball.ballInOver,
    label: buildRecentBallLabel(ball),
    runsTotal: ball.runsBatter + ball.runsExtras,
    isWicket: isCountedWicket(ball.wicketType),
    extraType: ball.extraType,
  }));

  let striker: LiveBatterLineDto | null = null;
  let nonStriker: LiveBatterLineDto | null = null;
  let bowler: LiveBowlerLineDto | null = null;

  // Privacy rule: individual active batter/bowler lines are hidden for `player` role
  if (role !== 'player' && activeInnings && activeDeliveries.length > 0) {
    const scorecard = aggregateInningsScorecard({
      inningsRow: activeInnings,
      inningsDeliveries: activeDeliveries,
      squadMap,
      role,
      callerPlayerProfileId: null,
    });
    const lastBall = activeDeliveries[activeDeliveries.length - 1];
    const strikerLine = scorecard.battingLines.find((b) => b.squadId === lastBall.strikerSquadId);
    const nonStrikerLine = scorecard.battingLines.find(
      (b) => b.squadId === lastBall.nonStrikerSquadId,
    );
    const bowlerLine = scorecard.bowlingLines.find((bw) => bw.squadId === lastBall.bowlerSquadId);

    if (strikerLine) {
      striker = {
        squadId: strikerLine.squadId,
        displayName: strikerLine.displayName,
        runs: strikerLine.runs,
        ballsFaced: strikerLine.ballsFaced,
        fours: strikerLine.fours,
        sixes: strikerLine.sixes,
        isStriker: true,
      };
    }
    if (nonStrikerLine) {
      nonStriker = {
        squadId: nonStrikerLine.squadId,
        displayName: nonStrikerLine.displayName,
        runs: nonStrikerLine.runs,
        ballsFaced: nonStrikerLine.ballsFaced,
        fours: nonStrikerLine.fours,
        sixes: nonStrikerLine.sixes,
        isStriker: false,
      };
    }
    if (bowlerLine) {
      bowler = {
        squadId: bowlerLine.squadId,
        displayName: bowlerLine.displayName,
        overs: bowlerLine.overs,
        maidens: bowlerLine.maidens,
        runsConceded: bowlerLine.runsConceded,
        wickets: bowlerLine.wickets,
      };
    }
  }

  return {
    match: {
      id: match.id,
      teamId: match.teamId,
      title: match.title,
      matchType: match.matchType,
      opponentName: match.opponentName,
      oversLimit: match.oversLimit,
      status: match.status,
      matchDate: match.matchDate,
    },
    role,
    innings: inningsSummaries,
    activeInningsNumber: activeInnings?.inningsNumber ?? null,
    targetRuns,
    requiredRuns,
    ballsRemaining,
    requiredRunRate,
    resultSummary: computeMatchResultSummary({
      status: match.status,
      matchType: match.matchType,
      opponentName: match.opponentName,
      inningsList: inningsRows,
      squadCountBySide,
    }),
    recentBalls,
    striker,
    nonStriker,
    bowler,
  };
}

export async function getMatchScorecard(
  matchId: string,
  callerUserId: string,
): Promise<MatchScorecardDto> {
  const ctx = await loadMatchScoreboardContext(matchId, callerUserId);
  const {
    match,
    role,
    callerPlayerProfileId,
    inningsRows,
    squadMap,
    squadCountBySide,
    deliveriesByInnings,
  } = ctx;

  const scorecardInnings = inningsRows.map((inningsRow) =>
    aggregateInningsScorecard({
      inningsRow,
      inningsDeliveries: deliveriesByInnings.get(inningsRow.id) ?? [],
      squadMap,
      role,
      callerPlayerProfileId,
    }),
  );

  return {
    match: {
      id: match.id,
      teamId: match.teamId,
      title: match.title,
      matchType: match.matchType,
      opponentName: match.opponentName,
      oversLimit: match.oversLimit,
      status: match.status,
      matchDate: match.matchDate,
    },
    role,
    isFilteredForPlayer: role === 'player',
    callerPlayerProfileId,
    resultSummary: computeMatchResultSummary({
      status: match.status,
      matchType: match.matchType,
      opponentName: match.opponentName,
      inningsList: inningsRows,
      squadCountBySide,
    }),
    innings: scorecardInnings,
  };
}
