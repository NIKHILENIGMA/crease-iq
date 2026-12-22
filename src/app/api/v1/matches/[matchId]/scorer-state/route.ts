import { requireSessionUser } from '@/lib/auth';
import { handleRouteError, ok } from '@/lib/http/envelope';
import { getScorerState } from '@/lib/services/scoring.service';

export async function GET(request: Request, context: { params: Promise<{ matchId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const { matchId } = await context.params;
    const state = await getScorerState(matchId, user.id);
    return ok(state);
  } catch (error) {
    return handleRouteError(error);
  }
}
