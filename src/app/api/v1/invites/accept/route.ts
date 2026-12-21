import { requireSessionUser } from '@/lib/auth';
import { fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { acceptInvite } from '@/lib/services/invite.service';
import { acceptInviteSchema } from '@/lib/validators/teams';

export async function POST(request: Request) {
  try {
    const user = await requireSessionUser(request.headers);
    const body: unknown = await request.json().catch(() => null);
    const parsed = acceptInviteSchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const result = await acceptInvite(user.id, parsed.data.token);
    return ok(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
