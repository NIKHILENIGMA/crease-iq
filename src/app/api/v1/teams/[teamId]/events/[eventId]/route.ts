import { z } from 'zod';
import { requireSessionUser } from '@/lib/auth';
import { fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { deleteTeamEvent, updateTeamEvent } from '@/lib/services/events.service';
import { updateEventSchema } from '@/lib/validators/events';

const eventIdSchema = z.uuid('Invalid event ID');

export async function PATCH(
  request: Request,
  context: { params: Promise<{ teamId: string; eventId: string }> },
) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId, eventId } = await context.params;
    const idCheck = eventIdSchema.safeParse(eventId);
    if (!idCheck.success) {
      return fromZodError(idCheck.error);
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = updateEventSchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const event = await updateTeamEvent(teamId, idCheck.data, user.id, parsed.data);
    return ok({ event });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ teamId: string; eventId: string }> },
) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId, eventId } = await context.params;
    const idCheck = eventIdSchema.safeParse(eventId);
    if (!idCheck.success) {
      return fromZodError(idCheck.error);
    }

    const result = await deleteTeamEvent(teamId, idCheck.data, user.id);
    return ok(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
