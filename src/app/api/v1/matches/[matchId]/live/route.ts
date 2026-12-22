import { requireSessionUser } from '@/lib/auth';
import { fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { getLiveScoreboard } from '@/lib/services/scoreboard.service';
import { matchIdParamSchema } from '@/lib/validators/scoreboard';

export async function GET(request: Request, context: { params: Promise<{ matchId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const params = await context.params;
    const parsed = matchIdParamSchema.safeParse(params);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const scoreboard = await getLiveScoreboard(parsed.data.matchId, user.id);
    const response = ok(scoreboard);
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}
