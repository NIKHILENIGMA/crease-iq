import { z } from 'zod';

export const teamRoleSchema = z.enum(['coach', 'scorer', 'player']);
export type TeamRole = z.infer<typeof teamRoleSchema>;

export const createTeamSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Team name must be at least 2 characters')
    .max(80, 'Team name must be at most 80 characters'),
  logoUrl: z.url('Logo URL must be a valid URL').optional(),
});
export type CreateTeamInput = z.infer<typeof createTeamSchema>;

export const createPlayerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Player name must be at least 2 characters')
    .max(80, 'Player name must be at most 80 characters'),
  jerseyNumber: z.number().int().min(0).max(999).optional(),
  battingStyle: z.string().trim().min(1).max(40).optional(),
  bowlingStyle: z.string().trim().min(1).max(40).optional(),
});
export type CreatePlayerInput = z.infer<typeof createPlayerSchema>;

export const inviteTypeSchema = z.enum(['team_join', 'player_claim']);
export type InviteType = z.infer<typeof inviteTypeSchema>;

export const createInviteSchema = z
  .object({
    type: inviteTypeSchema,
    playerProfileId: z.uuid('Invalid player profile ID').optional(),
  })
  .refine((value) => value.type !== 'player_claim' || Boolean(value.playerProfileId), {
    message: 'playerProfileId is required when type is player_claim',
    path: ['playerProfileId'],
  });
export type CreateInviteInput = z.infer<typeof createInviteSchema>;

export const acceptInviteSchema = z.object({
  token: z.string().trim().min(16, 'Invalid invite token').max(256, 'Invalid invite token'),
});
export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;

export const updateMemberRoleSchema = z.object({
  role: teamRoleSchema,
});
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;

export const logoSignatureSchema = z.object({
  teamId: z.string().trim().min(1).optional(),
});
export type LogoSignatureInput = z.infer<typeof logoSignatureSchema>;

export interface TeamSummaryDto {
  teamId: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  role: TeamRole;
}

export interface PlayerProfileDto {
  id: string;
  teamId: string;
  userId: string | null;
  displayName: string;
  jerseyNumber: number | null;
  battingStyle: string | null;
  bowlingStyle: string | null;
  isActive: boolean;
}

export interface TeamMemberDto {
  memberId: string;
  userId: string;
  name: string;
  email: string;
  role: TeamRole;
}

export interface CreatedInviteDto {
  inviteUrl: string;
  expiresAt: string;
  type: InviteType;
}

export interface CloudinarySignatureDto {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
}
