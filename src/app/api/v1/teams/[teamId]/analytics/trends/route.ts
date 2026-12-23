import { requireSessionUser } from '@/lib/auth';
import { fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { getAnalyticsTrends } from '@/lib/services/analytics.service';
import { analyticsTrendsQuerySchema } from '@/lib/validators/analytics';

export async function GET(request: Request, context: { params: Promise<{ teamId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId } = await context.params;
    const { searchParams } = new URL(request.url);

    const parsed = analyticsTrendsQuerySchema.safeParse({
      matchId: searchParams.get('matchId') ?? undefined,
      playerId: searchParams.get('playerId') ?? undefined,
      lastN: searchParams.get('lastN') ?? undefined,
    });
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const trends = await getAnalyticsTrends(teamId, user.id, parsed.data);
    const response = ok(trends);
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}
