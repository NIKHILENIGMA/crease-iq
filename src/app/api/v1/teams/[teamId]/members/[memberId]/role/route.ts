import { requireSessionUser } from '@/lib/auth';
import { fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { updateMemberRole } from '@/lib/services/team.service';
import { updateMemberRoleSchema } from '@/lib/validators/teams';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ teamId: string; memberId: string }> },
) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId, memberId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = updateMemberRoleSchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const updated = await updateMemberRole(teamId, memberId, user.id, parsed.data.role);
    return ok(updated);
  } catch (error) {
    return handleRouteError(error);
  }
}
