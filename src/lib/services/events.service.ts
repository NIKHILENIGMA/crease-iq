import { and, asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { teamEvents } from '@/db/schema';
import { AppError } from '@/lib/http/envelope';
import { requireTeamRole } from '@/lib/services/team.service';
import type { CreateEventInput, TeamEventDto, UpdateEventInput } from '@/lib/validators/events';
import type { TeamRole } from '@/lib/validators/teams';

function toTeamEventDto(row: typeof teamEvents.$inferSelect): TeamEventDto {
  return {
    id: row.id,
    teamId: row.teamId,
    title: row.title,
    venue: row.venue,
    eventAt: row.eventAt.toISOString(),
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listTeamEvents(
  teamId: string,
  callerUserId: string,
): Promise<{ role: TeamRole; events: TeamEventDto[] }> {
  const role = await requireTeamRole(teamId, callerUserId, ['coach', 'scorer', 'player']);

  const rows = await db
    .select()
    .from(teamEvents)
    .where(eq(teamEvents.teamId, teamId))
    .orderBy(asc(teamEvents.eventAt));

  return {
    role,
    events: rows.map(toTeamEventDto),
  };
}

export async function createTeamEvent(
  teamId: string,
  callerUserId: string,
  input: CreateEventInput,
): Promise<TeamEventDto> {
  await requireTeamRole(teamId, callerUserId, ['coach']);

  const [created] = await db
    .insert(teamEvents)
    .values({
      teamId,
      title: input.title,
      venue: input.venue,
      eventAt: new Date(input.eventAt),
      createdBy: callerUserId,
    })
    .returning();

  if (!created) {
    throw new AppError('INTERNAL_ERROR', 'Failed to create event', 500);
  }

  return toTeamEventDto(created);
}

export async function updateTeamEvent(
  teamId: string,
  eventId: string,
  callerUserId: string,
  input: UpdateEventInput,
): Promise<TeamEventDto> {
  await requireTeamRole(teamId, callerUserId, ['coach']);

  const updates: Partial<typeof teamEvents.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.title !== undefined) updates.title = input.title;
  if (input.venue !== undefined) updates.venue = input.venue;
  if (input.eventAt !== undefined) updates.eventAt = new Date(input.eventAt);

  const [updated] = await db
    .update(teamEvents)
    .set(updates)
    .where(and(eq(teamEvents.id, eventId), eq(teamEvents.teamId, teamId)))
    .returning();

  if (!updated) {
    throw new AppError('NOT_FOUND', 'Event not found', 404);
  }

  return toTeamEventDto(updated);
}

export async function deleteTeamEvent(
  teamId: string,
  eventId: string,
  callerUserId: string,
): Promise<{ deleted: true }> {
  await requireTeamRole(teamId, callerUserId, ['coach']);

  const deletedRows = await db
    .delete(teamEvents)
    .where(and(eq(teamEvents.id, eventId), eq(teamEvents.teamId, teamId)))
    .returning({ id: teamEvents.id });

  if (deletedRows.length === 0) {
    throw new AppError('NOT_FOUND', 'Event not found', 404);
  }

  return { deleted: true };
}
