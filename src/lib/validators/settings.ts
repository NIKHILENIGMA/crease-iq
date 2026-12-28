import { z } from 'zod';

export const playingRoleSchema = z.enum(['batsman', 'bowler', 'all_rounder', 'wicketkeeper']);
export type PlayingRole = z.infer<typeof playingRoleSchema>;

export const updateProfileSettingsSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(80, 'Name must be at most 80 characters')
      .optional(),
    image: z.url('Profile image must be a valid URL').nullable().optional(),
    playingRole: playingRoleSchema.nullable().optional(),
    battingStyle: z
      .string()
      .trim()
      .max(60, 'Batting style must be at most 60 characters')
      .nullable()
      .optional(),
    bowlingStyle: z
      .string()
      .trim()
      .max(60, 'Bowling style must be at most 60 characters')
      .nullable()
      .optional(),
    emailNotificationsEnabled: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one setting field must be provided',
  });
export type UpdateProfileSettingsInput = z.infer<typeof updateProfileSettingsSchema>;

export const profileSettingsResponseSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  image: z.string().nullable(),
  playingRole: playingRoleSchema.nullable(),
  battingStyle: z.string().nullable(),
  bowlingStyle: z.string().nullable(),
  emailNotificationsEnabled: z.boolean(),
});
export type ProfileSettingsDto = z.infer<typeof profileSettingsResponseSchema>;

export const uploadSignatureRequestSchema = z.object({
  teamId: z.string().trim().min(1).optional(),
  purpose: z.enum(['team_logo', 'avatar']).default('team_logo'),
});
export type UploadSignatureRequest = z.infer<typeof uploadSignatureRequestSchema>;
