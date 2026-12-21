import { requireSessionUser } from '@/lib/auth';
import { created, fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { createTeam, listUserTeams } from '@/lib/services/team.service';
import { createTeamSchema } from '@/lib/validators/teams';

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser(request.headers);
    const teams = await listUserTeams(user.id);
    return ok(teams);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireSessionUser(request.headers);
    const body: unknown = await request.json().catch(() => null);
    const parsed = createTeamSchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const team = await createTeam(user.id, parsed.data);
    return created(team);
  } catch (error) {
    return handleRouteError(error);
  }
}
