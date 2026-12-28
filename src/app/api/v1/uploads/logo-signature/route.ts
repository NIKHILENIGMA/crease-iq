import { createHash } from 'node:crypto';
import { requireSessionUser } from '@/lib/auth';
import { AppError, fromZodError, handleRouteError, ok } from '@/lib/http/envelope';
import { generateCloudinaryLogoSignature } from '@/lib/services/team.service';
import { uploadSignatureRequestSchema } from '@/lib/validators/settings';

export async function POST(request: Request) {
  try {
    const user = await requireSessionUser(request.headers);
    const body: unknown = await request.json().catch(() => ({}));
    const parsed = uploadSignatureRequestSchema.safeParse(body);
    if (!parsed.success) {
      return fromZodError(parsed.error);
    }

    if (parsed.data.purpose === 'avatar') {
      const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
      const apiKey = process.env.CLOUDINARY_API_KEY;
      const apiSecret = process.env.CLOUDINARY_API_SECRET;
      if (!cloudName || !apiKey || !apiSecret) {
        throw new AppError('INTERNAL_ERROR', 'Cloudinary upload is not configured', 500);
      }

      const timestamp = Math.floor(Date.now() / 1000);
      const folder = 'creaseiq/avatars';
      const payloadToSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
      const signature = createHash('sha1').update(payloadToSign).digest('hex');

      return ok({ signature, timestamp, cloudName, apiKey, folder });
    }

    const signature = await generateCloudinaryLogoSignature(user.id, parsed.data.teamId);
    return ok(signature);
  } catch (error) {
    return handleRouteError(error);
  }
}
