import { z } from 'zod';
import { matchStatusSchema } from './matches';
import { teamRoleSchema } from './teams';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const analyticsOverviewQuerySchema = z.object({
  playerId: z.string().uuid('Invalid playerId').optional(),
  matchId: z.string().uuid('Invalid matchId').optional(),
  from: z.string().regex(isoDateRegex, 'Invalid from date (YYYY-MM-DD)').optional(),
  to: z.string().regex(isoDateRegex, 'Invalid to date (YYYY-MM-DD)').optional(),
});
export type AnalyticsOverviewQuery = z.infer<typeof analyticsOverviewQuerySchema>;

export const analyticsTrendsQuerySchema = z.object({
  matchId: z.string().uuid('Invalid matchId').optional(),
  playerId: z.string().uuid('Invalid playerId').optional(),
  lastN: z.coerce.number().int().min(1).max(20).default(5),
});
export type AnalyticsTrendsQuery = z.infer<typeof analyticsTrendsQuerySchema>;

export const analyticsDismissalsSchema = z.object({
  caught: z.number().int().min(0),
  bowled: z.number().int().min(0),
  lbw: z.number().int().min(0),
  runOut: z.number().int().min(0),
  stumped: z.number().int().min(0),
  hitWicket: z.number().int().min(0),
});
export type AnalyticsDismissalsDto = z.infer<typeof analyticsDismissalsSchema>;

export const analyticsBattingPhaseSchema = z.object({
  phaseName: z.string(),
  runs: z.number().int().min(0),
  balls: z.number().int().min(0),
  strikeRate: z.number().min(0),
});
export type AnalyticsBattingPhaseDto = z.infer<typeof analyticsBattingPhaseSchema>;

export const analyticsBowlingPhaseSchema = z.object({
  phaseName: z.string(),
  overs: z.string(),
  runs: z.number().int().min(0),
  wickets: z.number().int().min(0),
  economy: z.number().min(0),
});
export type AnalyticsBowlingPhaseDto = z.infer<typeof analyticsBowlingPhaseSchema>;

export const analyticsBattingOverviewSchema = z.object({
  runs: z.number().int().min(0),
  innings: z.number().int().min(0),
  notOuts: z.number().int().min(0),
  average: z.number().min(0),
  strikeRate: z.number().min(0),
  boundaryPct: z.number().min(0),
  dotBallPct: z.number().min(0),
  fours: z.number().int().min(0),
  sixes: z.number().int().min(0),
  dismissals: analyticsDismissalsSchema,
  byPhase: z.array(analyticsBattingPhaseSchema),
});
export type AnalyticsBattingOverviewDto = z.infer<typeof analyticsBattingOverviewSchema>;

export const analyticsBowlingOverviewSchema = z.object({
  overs: z.string(),
  legalBalls: z.number().int().min(0),
  wickets: z.number().int().min(0),
  runsConceded: z.number().int().min(0),
  economy: z.number().min(0),
  dotBallPct: z.number().min(0),
  extras: z.object({
    wides: z.number().int().min(0),
    noBalls: z.number().int().min(0),
  }),
  byPhase: z.array(analyticsBowlingPhaseSchema),
});
export type AnalyticsBowlingOverviewDto = z.infer<typeof analyticsBowlingOverviewSchema>;

export const analyticsFieldingOverviewSchema = z.object({
  catches: z.number().int().min(0),
  runOuts: z.number().int().min(0),
  stumpings: z.number().int().min(0),
});
export type AnalyticsFieldingOverviewDto = z.infer<typeof analyticsFieldingOverviewSchema>;

export const analyticsFilterPlayerSchema = z.object({
  playerProfileId: z.string().uuid(),
  displayName: z.string(),
});
export type AnalyticsFilterPlayerDto = z.infer<typeof analyticsFilterPlayerSchema>;

export const analyticsFilterMatchSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  matchDate: z.string(),
  status: matchStatusSchema,
  oversLimit: z.number().int().min(1),
});
export type AnalyticsFilterMatchDto = z.infer<typeof analyticsFilterMatchSchema>;

export const analyticsOverviewResponseSchema = z.object({
  role: teamRoleSchema,
  isFilteredForPlayer: z.boolean(),
  effectivePlayerProfileId: z.string().uuid().nullable(),
  matchCount: z.number().int().min(0),
  batting: analyticsBattingOverviewSchema,
  bowling: analyticsBowlingOverviewSchema,
  fielding: analyticsFieldingOverviewSchema,
  availablePlayers: z.array(analyticsFilterPlayerSchema),
  availableMatches: z.array(analyticsFilterMatchSchema),
});
export type AnalyticsOverviewDto = z.infer<typeof analyticsOverviewResponseSchema>;

export const runRateWormPointSchema = z.object({
  overNumber: z.number().int().min(1),
  innings1RunRate: z.number().min(0).nullable(),
  innings2RunRate: z.number().min(0).nullable(),
  innings1Score: z.number().int().min(0).nullable(),
  innings2Score: z.number().int().min(0).nullable(),
});
export type RunRateWormPointDto = z.infer<typeof runRateWormPointSchema>;

export const playerFormPointSchema = z.object({
  matchId: z.string().uuid(),
  matchTitle: z.string(),
  matchDate: z.string(),
  opponent: z.string(),
  runsScored: z.number().int().min(0),
  ballsFaced: z.number().int().min(0),
  wicketsTaken: z.number().int().min(0),
  economy: z.number().min(0),
});
export type PlayerFormPointDto = z.infer<typeof playerFormPointSchema>;

export const analyticsTrendsResponseSchema = z.object({
  role: teamRoleSchema,
  isFilteredForPlayer: z.boolean(),
  effectivePlayerProfileId: z.string().uuid().nullable(),
  selectedMatchId: z.string().uuid().nullable(),
  runRateWorm: z.array(runRateWormPointSchema),
  playerForm: z.array(playerFormPointSchema),
});
export type AnalyticsTrendsDto = z.infer<typeof analyticsTrendsResponseSchema>;
