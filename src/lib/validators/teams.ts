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

export const venueNameSchema = z
  .string()
  .trim()
  .min(2, 'Venue name must be at least 2 characters')
  .max(80, 'Venue name must be at most 80 characters');

export const updateTeamSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Team name must be at least 2 characters')
      .max(80, 'Team name must be at most 80 characters')
      .optional(),
    logoUrl: z.url('Logo URL must be a valid URL').nullable().optional(),
    venues: z.array(venueNameSchema).max(30, 'Maximum 30 venues allowed').optional(),
  })
  .refine(
    (data) => data.name !== undefined || data.logoUrl !== undefined || data.venues !== undefined,
    {
      message: 'At least one field (name, logoUrl, or venues) must be provided',
    },
  );
export type UpdateTeamInput = z.infer<typeof updateTeamSchema>;

export const inviteTypeSchema = z.enum(['team_join']);
export type InviteType = z.infer<typeof inviteTypeSchema>;

export const createInviteSchema = z.object({
  type: inviteTypeSchema.default('team_join'),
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
  venues: string[];
}

export interface PlayerProfileDto {
  id: string;
  teamId: string;
  userId: string | null;
  displayName: string;
  email: string | null;
  imageUrl: string | null;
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
