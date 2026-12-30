import { z } from 'zod';

export const sendTeamEmailSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(2, 'Subject must be at least 2 characters')
    .max(160, 'Subject must be at most 160 characters'),
  body: z
    .string()
    .trim()
    .min(2, 'Message must be at least 2 characters')
    .max(5000, 'Message must be at most 5000 characters'),
  recipientUserIds: z.union([
    z.literal('all'),
    z
      .array(z.string().trim().min(1, 'Recipient ID cannot be empty'))
      .min(1, 'Select at least one recipient'),
  ]),
});
export type SendTeamEmailInput = z.infer<typeof sendTeamEmailSchema>;

export interface TeamEmailLogDto {
  id: string;
  subject: string;
  body: string;
  recipientCount: number;
  recipientEmails: string[];
  status: string;
  createdAt: string;
}

export interface ListTeamEmailLogsResponseDto {
  logs: TeamEmailLogDto[];
}

export interface SendTeamEmailResponseDto {
  log: TeamEmailLogDto;
  sentCount: number;
  skippedOptOutCount: number;
}
