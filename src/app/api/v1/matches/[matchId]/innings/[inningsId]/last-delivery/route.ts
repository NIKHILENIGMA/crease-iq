import { requireSessionUser } from '@/lib/auth';
import { fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { updateLastDelivery } from '@/lib/services/scoring.service';
import { updateLastDeliverySchema } from '@/lib/validators/scoring';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ matchId: string; inningsId: string }> },
) {
  try {
    const user = await requireSessionUser(request.headers);
    const { matchId, inningsId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = updateLastDeliverySchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const totals = await updateLastDelivery(matchId, inningsId, user.id, parsed.data);
    return ok(totals);
  } catch (error) {
    return handleRouteError(error);
  }
}
