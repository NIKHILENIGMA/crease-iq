import { requireSessionUser } from '@/lib/auth';
import { handleRouteError, ok } from '@/lib/http/envelope';
import { completeInnings } from '@/lib/services/scoring.service';

export async function POST(
  request: Request,
  context: { params: Promise<{ matchId: string; inningsId: string }> },
) {
  try {
    const user = await requireSessionUser(request.headers);
    const { matchId, inningsId } = await context.params;
    const result = await completeInnings(matchId, inningsId, user.id);
    return ok(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
