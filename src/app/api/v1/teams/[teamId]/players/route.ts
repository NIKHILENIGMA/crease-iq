import { requireSessionUser } from '@/lib/auth';
import { created, fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { createPlayerProfile, getTeamRoster } from '@/lib/services/team.service';
import { createPlayerSchema } from '@/lib/validators/teams';

export async function GET(request: Request, context: { params: Promise<{ teamId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId } = await context.params;
    const roster = await getTeamRoster(teamId, user.id);
    return ok(roster);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ teamId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = createPlayerSchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const player = await createPlayerProfile(teamId, user.id, parsed.data);
    return created(player);
  } catch (error) {
    return handleRouteError(error);
  }
}
