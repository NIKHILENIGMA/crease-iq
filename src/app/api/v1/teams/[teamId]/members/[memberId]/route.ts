import { requireSessionUser } from '@/lib/auth';
import { AppError, handleRouteError, ok } from '@/lib/http/envelope';
import { kickTeamMember } from '@/lib/services/team.service';

export async function DELETE(
  request: Request,
  context: { params: Promise<{ teamId: string; memberId: string }> },
) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId, memberId } = await context.params;

    if (!teamId.trim() || !memberId.trim()) {
      throw new AppError('VALIDATION_ERROR', 'Invalid team or member identifier', 400);
    }

    const result = await kickTeamMember(teamId, memberId, user.id);
    return ok(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
