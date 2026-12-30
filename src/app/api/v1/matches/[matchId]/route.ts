import { requireSessionUser } from '@/lib/auth';
import { fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { softDeleteMatch } from '@/lib/services/match.service';
import { matchIdParamSchema } from '@/lib/validators/scoreboard';

export async function DELETE(request: Request, context: { params: Promise<{ matchId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const params = await context.params;
    const parsed = matchIdParamSchema.safeParse(params);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const result = await softDeleteMatch(parsed.data.matchId, user.id);
    return ok(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
