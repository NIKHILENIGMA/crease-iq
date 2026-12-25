import { z } from 'zod';
import type { InningsSide, MatchStatus, MatchType } from './matches';

export const extraTypeSchema = z.enum(['none', 'wide', 'no_ball', 'bye', 'leg_bye']);
export type ExtraType = z.infer<typeof extraTypeSchema>;

export const wicketTypeSchema = z.enum([
  'none',
  'bowled',
  'caught',
  'lbw',
  'run_out',
  'stumped',
  'hit_wicket',
  'retired_hurt',
]);
export type WicketType = z.infer<typeof wicketTypeSchema>;

export function isLegalDelivery(extraType: ExtraType): boolean {
  return extraType !== 'wide' && extraType !== 'no_ball';
}

export function isCountedWicket(wicketType: WicketType): boolean {
  return wicketType !== 'none' && wicketType !== 'retired_hurt';
}

const FIELDER_WICKET_TYPES = new Set<WicketType>(['caught', 'run_out', 'stumped']);

function validateDeliveryConsistency(
  data: {
    strikerSquadId: string;
    nonStrikerSquadId: string;
    runsBatter: number;
    runsExtras: number;
    extraType: ExtraType;
    wicketType: WicketType;
    dismissedSquadId: string | null;
    fielderSquadId: string | null;
  },
  ctx: z.RefinementCtx,
): void {
  if (data.strikerSquadId === data.nonStrikerSquadId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Striker and non-striker must be different players',
      path: ['nonStrikerSquadId'],
    });
  }

  if (
    (data.extraType === 'wide' || data.extraType === 'bye' || data.extraType === 'leg_bye') &&
    data.runsBatter !== 0
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Batter runs must be 0 on a ${data.extraType}`,
      path: ['runsBatter'],
    });
  }

  if ((data.extraType === 'wide' || data.extraType === 'no_ball') && data.runsExtras < 1) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `${data.extraType} must include at least 1 extra run`,
      path: ['runsExtras'],
    });
  }

  if (data.extraType === 'none' && data.runsExtras !== 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Extra runs must be 0 when extraType is none',
      path: ['runsExtras'],
    });
  }

  if (data.wicketType === 'none') {
    if (data.dismissedSquadId !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'dismissedSquadId must be null when wicketType is none',
        path: ['dismissedSquadId'],
      });
    }
    if (data.fielderSquadId !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'fielderSquadId must be null when wicketType is none',
        path: ['fielderSquadId'],
      });
    }
    return;
  }

  if (
    !data.dismissedSquadId ||
    (data.dismissedSquadId !== data.strikerSquadId &&
      data.dismissedSquadId !== data.nonStrikerSquadId)
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Dismissed player must be either the striker or non-striker',
      path: ['dismissedSquadId'],
    });
  }

  if (data.fielderSquadId !== null && !FIELDER_WICKET_TYPES.has(data.wicketType)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Fielder credit is not valid for ${data.wicketType}`,
      path: ['fielderSquadId'],
    });
  }
}

export const deliveryInputSchema = z
  .object({
    clientEventId: z.string().uuid('Invalid clientEventId UUID'),
    sequenceNumber: z.number().int().min(1, 'sequenceNumber must be at least 1'),
    overNumber: z.number().int().min(1, 'overNumber must be at least 1'),
    ballInOver: z.number().int().min(1).max(6, 'ballInOver must be between 1 and 6'),
    strikerSquadId: z.string().uuid('Invalid strikerSquadId'),
    nonStrikerSquadId: z.string().uuid('Invalid nonStrikerSquadId'),
    bowlerSquadId: z.string().uuid('Invalid bowlerSquadId'),
    runsBatter: z.number().int().min(0).max(6),
    runsExtras: z.number().int().min(0).max(6),
    extraType: extraTypeSchema,
    wicketType: wicketTypeSchema,
    dismissedSquadId: z.string().uuid().nullable(),
    fielderSquadId: z.string().uuid().nullable(),
  })
  .superRefine(validateDeliveryConsistency);

export type DeliveryInput = z.infer<typeof deliveryInputSchema>;

export const syncDeliveriesSchema = z.object({
  deliveries: z
    .array(deliveryInputSchema)
    .min(1, 'At least one delivery is required')
    .max(100, 'Cannot sync more than 100 deliveries per batch'),
});

export type SyncDeliveriesInput = z.infer<typeof syncDeliveriesSchema>;

export const updateLastDeliverySchema = z
  .object({
    strikerSquadId: z.string().uuid('Invalid strikerSquadId'),
    nonStrikerSquadId: z.string().uuid('Invalid nonStrikerSquadId'),
    bowlerSquadId: z.string().uuid('Invalid bowlerSquadId'),
    runsBatter: z.number().int().min(0).max(6),
    runsExtras: z.number().int().min(0).max(6),
    extraType: extraTypeSchema,
    wicketType: wicketTypeSchema,
    dismissedSquadId: z.string().uuid().nullable(),
    fielderSquadId: z.string().uuid().nullable(),
  })
  .superRefine(validateDeliveryConsistency);

export type UpdateLastDeliveryInput = z.infer<typeof updateLastDeliverySchema>;

export interface InningsTotalsDto {
  totalRuns: number;
  totalWickets: number;
  legalBalls: number;
  isCompleted: boolean;
}

export interface SyncDeliveriesResultDto {
  syncedIds: string[];
  inningsTotals: InningsTotalsDto;
  matchStatus: MatchStatus;
}

export interface UndoDeliveryResultDto {
  undoneClientEventId: string | null;
  inningsTotals: InningsTotalsDto;
}

export interface ScorerSquadMemberDto {
  id: string;
  side: InningsSide;
  playerProfileId: string | null;
  displayName: string;
  battingOrder: number | null;
  battingStyle: string | null;
  bowlingStyle: string | null;
}

export interface ScorerDeliveryDto {
  id: string;
  clientEventId: string;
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

export interface ScorerInningsDto {
  id: string;
  inningsNumber: number;
  battingSide: InningsSide;
  bowlingSide: InningsSide;
  totalRuns: number;
  totalWickets: number;
  legalBalls: number;
  isCompleted: boolean;
}

export interface ScorerStateDto {
  match: {
    id: string;
    teamId: string;
    title: string;
    matchType: MatchType;
    opponentName: string | null;
    oversLimit: number;
    status: MatchStatus;
  };
  role: 'coach' | 'scorer';
  squads: ScorerSquadMemberDto[];
  innings: ScorerInningsDto[];
  activeInningsId: string | null;
  deliveries: ScorerDeliveryDto[];
}
