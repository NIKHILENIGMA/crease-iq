import { z } from 'zod';
import { inningsSideSchema, matchStatusSchema, matchTypeSchema } from './matches';
import { extraTypeSchema } from './scoring';
import { teamRoleSchema } from './teams';

export const matchIdParamSchema = z.object({
  matchId: z.string().uuid('Invalid match ID'),
});
export type MatchIdParam = z.infer<typeof matchIdParamSchema>;

export const scoreboardMatchSummarySchema = z.object({
  id: z.string().uuid(),
  teamId: z.string().uuid(),
  title: z.string(),
  matchType: matchTypeSchema,
  opponentName: z.string().nullable(),
  oversLimit: z.number().int().min(1),
  status: matchStatusSchema,
  matchDate: z.string(),
});
export type ScoreboardMatchSummaryDto = z.infer<typeof scoreboardMatchSummarySchema>;

export const recentBallOutcomeSchema = z.object({
  sequenceNumber: z.number().int().min(1),
  overNumber: z.number().int().min(1),
  ballInOver: z.number().int().min(0),
  label: z.string(),
  runsTotal: z.number().int().min(0),
  isWicket: z.boolean(),
  extraType: extraTypeSchema,
});
export type RecentBallOutcomeDto = z.infer<typeof recentBallOutcomeSchema>;

export const liveInningsSummarySchema = z.object({
  id: z.string().uuid(),
  inningsNumber: z.number().int().min(1).max(2),
  battingSide: inningsSideSchema,
  bowlingSide: inningsSideSchema,
  totalRuns: z.number().int().min(0),
  totalWickets: z.number().int().min(0),
  legalBalls: z.number().int().min(0),
  overs: z.string(),
  runRate: z.string(),
  isCompleted: z.boolean(),
});
export type LiveInningsSummaryDto = z.infer<typeof liveInningsSummarySchema>;

export const liveBatterLineSchema = z.object({
  squadId: z.string().uuid(),
  displayName: z.string(),
  runs: z.number().int().min(0),
  ballsFaced: z.number().int().min(0),
  fours: z.number().int().min(0),
  sixes: z.number().int().min(0),
  isStriker: z.boolean(),
});
export type LiveBatterLineDto = z.infer<typeof liveBatterLineSchema>;

export const liveBowlerLineSchema = z.object({
  squadId: z.string().uuid(),
  displayName: z.string(),
  overs: z.string(),
  maidens: z.number().int().min(0),
  runsConceded: z.number().int().min(0),
  wickets: z.number().int().min(0),
});
export type LiveBowlerLineDto = z.infer<typeof liveBowlerLineSchema>;

export const liveScoreboardResponseSchema = z.object({
  match: scoreboardMatchSummarySchema,
  role: teamRoleSchema,
  innings: z.array(liveInningsSummarySchema),
  activeInningsNumber: z.number().int().min(1).max(2).nullable(),
  targetRuns: z.number().int().min(1).nullable(),
  requiredRuns: z.number().int().min(0).nullable(),
  ballsRemaining: z.number().int().min(0).nullable(),
  requiredRunRate: z.string().nullable(),
  resultSummary: z.string().nullable(),
  recentBalls: z.array(recentBallOutcomeSchema),
  striker: liveBatterLineSchema.nullable(),
  nonStriker: liveBatterLineSchema.nullable(),
  bowler: liveBowlerLineSchema.nullable(),
});
export type LiveScoreboardDto = z.infer<typeof liveScoreboardResponseSchema>;

export const scorecardBattingLineSchema = z.object({
  squadId: z.string().uuid(),
  playerProfileId: z.string().uuid().nullable(),
  displayName: z.string(),
  runs: z.number().int().min(0),
  ballsFaced: z.number().int().min(0),
  fours: z.number().int().min(0),
  sixes: z.number().int().min(0),
  strikeRate: z.string(),
  dismissalText: z.string(),
  isOut: z.boolean(),
  isRetiredHurt: z.boolean(),
});
export type ScorecardBattingLineDto = z.infer<typeof scorecardBattingLineSchema>;

export const scorecardBowlingLineSchema = z.object({
  squadId: z.string().uuid(),
  playerProfileId: z.string().uuid().nullable(),
  displayName: z.string(),
  overs: z.string(),
  maidens: z.number().int().min(0),
  runsConceded: z.number().int().min(0),
  wickets: z.number().int().min(0),
  economy: z.string(),
  wides: z.number().int().min(0),
  noBalls: z.number().int().min(0),
});
export type ScorecardBowlingLineDto = z.infer<typeof scorecardBowlingLineSchema>;

export const scorecardFieldingLineSchema = z.object({
  squadId: z.string().uuid(),
  playerProfileId: z.string().uuid().nullable(),
  displayName: z.string(),
  catches: z.number().int().min(0),
  runOuts: z.number().int().min(0),
  stumpings: z.number().int().min(0),
});
export type ScorecardFieldingLineDto = z.infer<typeof scorecardFieldingLineSchema>;

export const scorecardExtrasSchema = z.object({
  total: z.number().int().min(0),
  wides: z.number().int().min(0),
  noBalls: z.number().int().min(0),
  byes: z.number().int().min(0),
  legByes: z.number().int().min(0),
});
export type ScorecardExtrasDto = z.infer<typeof scorecardExtrasSchema>;

export const scorecardInningsSchema = z.object({
  id: z.string().uuid(),
  inningsNumber: z.number().int().min(1).max(2),
  battingSide: inningsSideSchema,
  bowlingSide: inningsSideSchema,
  totalRuns: z.number().int().min(0),
  totalWickets: z.number().int().min(0),
  legalBalls: z.number().int().min(0),
  overs: z.string(),
  runRate: z.string(),
  isCompleted: z.boolean(),
  extras: scorecardExtrasSchema,
  battingLines: z.array(scorecardBattingLineSchema),
  bowlingLines: z.array(scorecardBowlingLineSchema),
  fieldingLines: z.array(scorecardFieldingLineSchema),
});
export type ScorecardInningsDto = z.infer<typeof scorecardInningsSchema>;

export const matchScorecardResponseSchema = z.object({
  match: scoreboardMatchSummarySchema,
  role: teamRoleSchema,
  isFilteredForPlayer: z.boolean(),
  callerPlayerProfileId: z.string().uuid().nullable(),
  resultSummary: z.string().nullable(),
  innings: z.array(scorecardInningsSchema),
});
export type MatchScorecardDto = z.infer<typeof matchScorecardResponseSchema>;
