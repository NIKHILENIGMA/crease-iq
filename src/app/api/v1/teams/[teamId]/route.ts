import { requireSessionUser } from '@/lib/auth';
import { fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { updateTeamDetails } from '@/lib/services/team.service';
import { updateTeamSchema } from '@/lib/validators/teams';

export async function PATCH(request: Request, context: { params: Promise<{ teamId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = updateTeamSchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const updated = await updateTeamDetails(teamId, user.id, parsed.data);
    return ok(updated);
  } catch (error) {
    return handleRouteError(error);
  }
}
