import { requireSessionUser } from '@/lib/auth';
import { created, fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { createTeamEvent, listTeamEvents } from '@/lib/services/events.service';
import { createEventSchema } from '@/lib/validators/events';

export async function GET(request: Request, context: { params: Promise<{ teamId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId } = await context.params;
    const result = await listTeamEvents(teamId, user.id);
    return ok(result);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ teamId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = createEventSchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const event = await createTeamEvent(teamId, user.id, parsed.data);
    return created({ event });
  } catch (error) {
    return handleRouteError(error);
  }
}
