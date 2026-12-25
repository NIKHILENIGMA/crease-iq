import { z } from 'zod';

export const matchTypeSchema = z.enum(['external', 'intra_squad']);
export type MatchType = z.infer<typeof matchTypeSchema>;

export const matchStatusSchema = z.enum(['scheduled', 'live', 'completed', 'abandoned']);
export type MatchStatus = z.infer<typeof matchStatusSchema>;

export const inningsSideSchema = z.enum(['home', 'away', 'squad_a', 'squad_b']);
export type InningsSide = z.infer<typeof inningsSideSchema>;

export const matchPhaseInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Phase name is required')
      .max(60, 'Phase name must be at most 60 characters'),
    startOver: z.number().int().min(1, 'Start over must be at least 1'),
    endOver: z.number().int().min(1, 'End over must be at least 1'),
  })
  .refine((phase) => phase.endOver >= phase.startOver, {
    message: 'Phase end over must be greater than or equal to start over',
    path: ['endOver'],
  });
export type MatchPhaseInput = z.infer<typeof matchPhaseInputSchema>;

export const rosterSquadEntrySchema = z.object({
  playerProfileId: z.string().uuid('Invalid player profile ID'),
  battingOrder: z.number().int().min(1).max(30).optional(),
});
export type RosterSquadEntry = z.infer<typeof rosterSquadEntrySchema>;

export const placeholderSquadEntrySchema = z.object({
  placeholderName: z
    .string()
    .trim()
    .min(1, 'Player name is required')
    .max(80, 'Player name must be at most 80 characters'),
  battingOrder: z.number().int().min(1).max(30).optional(),
});
export type PlaceholderSquadEntry = z.infer<typeof placeholderSquadEntrySchema>;

function hasUniqueIds(entries: RosterSquadEntry[]): boolean {
  const ids = entries.map((entry) => entry.playerProfileId);
  return new Set(ids).size === ids.length;
}

export function validateContiguousPhases(
  phases: MatchPhaseInput[],
  oversLimit: number,
): string | null {
  if (phases.length === 0) return null;

  const sorted = [...phases].sort((a, b) => a.startOver - b.startOver);
  if (sorted[0].startOver !== 1) {
    return 'Phases must start at over 1';
  }

  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    if (current.endOver > oversLimit) {
      return `Phase "${current.name}" cannot exceed ${oversLimit} overs`;
    }
    if (i > 0) {
      const prev = sorted[i - 1];
      if (current.startOver <= prev.endOver) {
        return `Phase "${current.name}" overlaps with "${prev.name}"`;
      }
      if (current.startOver !== prev.endOver + 1) {
        return `Gap detected between over ${prev.endOver} and over ${current.startOver}`;
      }
    }
  }

  const last = sorted[sorted.length - 1];
  if (last.endOver !== oversLimit) {
    return `Phases must end at over ${oversLimit}`;
  }

  return null;
}

export function resolveMatchPhases(
  oversLimit: number,
  phases?: MatchPhaseInput[],
): MatchPhaseInput[] {
  if (!phases || phases.length === 0) {
    return [{ name: 'Full Innings', startOver: 1, endOver: oversLimit }];
  }
  return [...phases].sort((a, b) => a.startOver - b.startOver);
}

export const createMatchSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(2, 'Match title must be at least 2 characters')
      .max(120, 'Match title must be at most 120 characters'),
    matchType: matchTypeSchema,
    opponentName: z
      .string()
      .trim()
      .max(80, 'Opponent name must be at most 80 characters')
      .optional(),
    oversLimit: z
      .number()
      .int('Overs must be a whole number')
      .min(1, 'Match must be at least 1 over')
      .max(100, 'Match cannot exceed 100 overs'),
    matchDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Match date must be YYYY-MM-DD'),
    phases: z.array(matchPhaseInputSchema).optional(),
    homeSquad: z.array(rosterSquadEntrySchema).optional(),
    awaySquad: z.array(placeholderSquadEntrySchema).optional(),
    squadA: z.array(rosterSquadEntrySchema).optional(),
    squadB: z.array(rosterSquadEntrySchema).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.phases && data.phases.length > 0) {
      const phaseError = validateContiguousPhases(data.phases, data.oversLimit);
      if (phaseError) {
        ctx.addIssue({
          code: 'custom',
          message: phaseError,
          path: ['phases'],
        });
      }
    }

    if (data.matchType === 'external') {
      if (!data.opponentName || data.opponentName.trim().length < 2) {
        ctx.addIssue({
          code: 'custom',
          message: 'Opponent name is required for external matches',
          path: ['opponentName'],
        });
      }
      if (!data.homeSquad || data.homeSquad.length < 2) {
        ctx.addIssue({
          code: 'custom',
          message: 'Home squad must have at least 2 players',
          path: ['homeSquad'],
        });
      } else if (!hasUniqueIds(data.homeSquad)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Home squad cannot contain duplicate players',
          path: ['homeSquad'],
        });
      }

      if (!data.awaySquad || data.awaySquad.length < 2) {
        ctx.addIssue({
          code: 'custom',
          message: 'Away squad must have at least 2 players',
          path: ['awaySquad'],
        });
      }
      return;
    }

    if (!data.squadA || data.squadA.length < 2) {
      ctx.addIssue({
        code: 'custom',
        message: 'Squad A must have at least 2 players',
        path: ['squadA'],
      });
    } else if (!hasUniqueIds(data.squadA)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Squad A cannot contain duplicate players',
        path: ['squadA'],
      });
    }

    if (!data.squadB || data.squadB.length < 2) {
      ctx.addIssue({
        code: 'custom',
        message: 'Squad B must have at least 2 players',
        path: ['squadB'],
      });
    } else if (!hasUniqueIds(data.squadB)) {
      ctx.addIssue({
        code: 'custom',
        message: 'Squad B cannot contain duplicate players',
        path: ['squadB'],
      });
    }

    if (data.squadA && data.squadB) {
      const squadAIds = new Set(data.squadA.map((player) => player.playerProfileId));
      const overlap = data.squadB.some((player) => squadAIds.has(player.playerProfileId));
      if (overlap) {
        ctx.addIssue({
          code: 'custom',
          message: 'A player cannot be assigned to both Squad A and Squad B',
          path: ['squadB'],
        });
      }
    }
  });
export type CreateMatchInput = z.infer<typeof createMatchSchema>;

export const updateMatchStatusSchema = z.object({
  status: z.enum(['live', 'completed', 'abandoned']),
  firstBattingSide: inningsSideSchema.optional(),
});
export type UpdateMatchStatusInput = z.infer<typeof updateMatchStatusSchema>;

export interface MatchPhaseDto {
  id: string;
  name: string;
  startOver: number;
  endOver: number;
  sortOrder: number;
}

export interface MatchSquadMemberDto {
  id: string;
  side: InningsSide;
  playerProfileId: string | null;
  placeholderName: string | null;
  battingOrder: number | null;
}

export interface InningsSummaryDto {
  id: string;
  inningsNumber: number;
  battingSide: InningsSide;
  bowlingSide: InningsSide;
  totalRuns: number;
  totalWickets: number;
  legalBalls: number;
  isCompleted: boolean;
}

export interface MatchSummaryDto {
  id: string;
  teamId: string;
  title: string;
  matchType: MatchType;
  opponentName: string | null;
  oversLimit: number;
  status: MatchStatus;
  matchDate: string;
  phases: MatchPhaseDto[];
  innings: InningsSummaryDto[];
  squadCount: number;
  createdAt: string;
}
