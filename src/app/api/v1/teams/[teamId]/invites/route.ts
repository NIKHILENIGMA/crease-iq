import { requireSessionUser } from '@/lib/auth';
import { created, fromZodError, handleRouteError } from '@/lib/http/envelope';
import { createInvite } from '@/lib/services/invite.service';
import { createInviteSchema } from '@/lib/validators/teams';

export async function POST(request: Request, context: { params: Promise<{ teamId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = createInviteSchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const invite = await createInvite(teamId, user.id, parsed.data);
    return created(invite);
  } catch (error) {
    return handleRouteError(error);
  }
}
