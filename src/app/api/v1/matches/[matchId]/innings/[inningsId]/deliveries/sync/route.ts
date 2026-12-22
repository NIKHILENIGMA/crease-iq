import { requireSessionUser } from '@/lib/auth';
import { fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { syncDeliveries } from '@/lib/services/scoring.service';
import { syncDeliveriesSchema } from '@/lib/validators/scoring';

export async function POST(
  request: Request,
  context: { params: Promise<{ matchId: string; inningsId: string }> },
) {
  try {
    const user = await requireSessionUser(request.headers);
    const { matchId, inningsId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = syncDeliveriesSchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const result = await syncDeliveries(matchId, inningsId, user.id, parsed.data);
    return ok(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
