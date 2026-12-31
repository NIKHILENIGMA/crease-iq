import { requireSessionUser } from '@/lib/auth';
import { created, fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { listTeamEmailLogs, sendTeamEmail } from '@/lib/services/email.service';
import { sendTeamEmailSchema } from '@/lib/validators/emails';

export async function GET(request: Request, context: { params: Promise<{ teamId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId } = await context.params;
    const result = await listTeamEmailLogs(teamId, user.id);
    return ok(result);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(request: Request, context: { params: Promise<{ teamId: string }> }) {
  try {
    const user = await requireSessionUser(request.headers);
    const { teamId } = await context.params;
    const body: unknown = await request.json().catch(() => null);
    const parsed = sendTeamEmailSchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const result = await sendTeamEmail(teamId, user.id, parsed.data);
    return created(result);
  } catch (error) {
    return handleRouteError(error);
  }
}
