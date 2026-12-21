import { requireSessionUser } from '@/lib/auth';
import { handleRouteError, ok } from '@/lib/http/envelope';
import { getTeamRoster } from '@/lib/services/team.service';

export async function GET(request: Request, context: { params: Promise<{ teamId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId } = await context.params;
    const roster = await getTeamRoster(teamId, user.id);
    return ok(roster);
  } catch (error) {
    return handleRouteError(error);
  }
}
