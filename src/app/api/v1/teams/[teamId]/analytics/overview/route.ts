import { requireSessionUser } from '@/lib/auth';
import { fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { getAnalyticsOverview } from '@/lib/services/analytics.service';
import { analyticsOverviewQuerySchema } from '@/lib/validators/analytics';

export async function GET(request: Request, context: { params: Promise<{ teamId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId } = await context.params;
    const { searchParams } = new URL(request.url);

    const parsed = analyticsOverviewQuerySchema.safeParse({
      playerId: searchParams.get('playerId') ?? undefined,
      matchId: searchParams.get('matchId') ?? undefined,
      from: searchParams.get('from') ?? undefined,
      to: searchParams.get('to') ?? undefined,
    });
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const overview = await getAnalyticsOverview(teamId, user.id, parsed.data);
    const response = ok(overview);
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}
