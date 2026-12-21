import { requireSessionUser } from '@/lib/auth';
import { fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { generateCloudinaryLogoSignature } from '@/lib/services/team.service';
import { logoSignatureSchema } from '@/lib/validators/teams';

export async function POST(request: Request) {
  try {
    const user = await requireSessionUser(request.headers);
    const body: unknown = await request.json().catch(() => ({}));
    const parsed = logoSignatureSchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const signature = await generateCloudinaryLogoSignature(user.id, parsed.data.teamId);
    return ok(signature);
  } catch (error) {
    return handleRouteError(error);
  }
}
