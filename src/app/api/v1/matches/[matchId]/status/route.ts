import { requireSessionUser } from '@/lib/auth';
import { fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { updateMatchStatus } from '@/lib/services/match.service';
import { updateMatchStatusSchema } from '@/lib/validators/matches';

export async function PATCH(request: Request, context: { params: Promise<{ matchId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const { matchId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = updateMatchStatusSchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const match = await updateMatchStatus(matchId, user.id, parsed.data);
    return ok(match);
  } catch (error) {
    return handleRouteError(error);
  }
}
