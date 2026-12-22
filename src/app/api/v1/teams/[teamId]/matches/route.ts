import { requireSessionUser } from '@/lib/auth';
import { created, fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { createMatch, listTeamMatches } from '@/lib/services/match.service';
import { createMatchSchema } from '@/lib/validators/matches';

export async function GET(request: Request, context: { params: Promise<{ teamId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId } = await context.params;
    const matches = await listTeamMatches(teamId, user.id);
    return ok(matches);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ teamId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = createMatchSchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const match = await createMatch(teamId, user.id, parsed.data);
    return created(match);
  } catch (error) {
    return handleRouteError(error);
  }
}
