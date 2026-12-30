import { z } from 'zod';

export const createEventSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Title must be at least 2 characters')
    .max(120, 'Title must be at most 120 characters'),
  venue: z
    .string()
    .trim()
    .min(2, 'Venue must be at least 2 characters')
    .max(160, 'Venue must be at most 160 characters'),
  eventAt: z.iso.datetime({
    offset: true,
    message: 'Event date & time must be a valid ISO datetime',
  }),
});
export type CreateEventInput = z.infer<typeof createEventSchema>;

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one event field must be provided',
  });
export type UpdateEventInput = z.infer<typeof updateEventSchema>;

export interface TeamEventDto {
  id: string;
  teamId: string;
  title: string;
  venue: string;
  eventAt: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}
