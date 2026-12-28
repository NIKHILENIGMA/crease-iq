import { requireSessionUser } from '@/lib/auth';
import { fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { getUserProfileSettings, updateUserProfileSettings } from '@/lib/services/settings.service';
import { updateProfileSettingsSchema } from '@/lib/validators/settings';

export async function GET(request: Request) {
  try {
    const user = await requireSessionUser(request.headers);
    const profile = await getUserProfileSettings(user.id);
    const response = ok(profile);
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireSessionUser(request.headers);
    const body: unknown = await request.json().catch(() => ({}));
    const parsed = updateProfileSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    const profile = await updateUserProfileSettings(user.id, parsed.data);
    return ok(profile);
  } catch (error) {
    return handleRouteError(error);
  }
}
