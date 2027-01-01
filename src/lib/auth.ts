import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { organization } from 'better-auth/plugins';
import { Resend } from 'resend';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { AppError } from '@/lib/http/envelope';

const resendApiKey = process.env.RESEND_API_KEY;
const resendFromEmail = process.env.RESEND_FROM_EMAIL ?? 'noreply@creaze.app';

function getTrustedOrigins(): string[] {
  const origins = new Set<string>(['http://localhost:3000']);
  const candidates = [
    process.env.BETTER_AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
  ];
  for (const raw of candidates) {
    if (!raw) continue;
    try {
      origins.add(new URL(raw).origin);
    } catch {
      // Ignore malformed URL values
    }
  }
  return Array.from(origins);
}

export const auth = betterAuth({
  trustedOrigins: getTrustedOrigins(),
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema,
  }),
  user: {
    additionalFields: {
      playingRole: {
        type: 'string',
        required: false,
      },
      battingStyle: {
        type: 'string',
        required: false,
      },
      bowlingStyle: {
        type: 'string',
        required: false,
      },
      emailNotificationsEnabled: {
        type: 'boolean',
        required: false,
        defaultValue: true,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    async sendResetPassword({ user, url }) {
      if (!resendApiKey) {
        return;
      }
      const resend = new Resend(resendApiKey);
      await resend.emails.send({
        from: resendFromEmail,
        to: user.email,
        subject: 'Reset your password',
        html: `<p>Hi ${user.name},</p><p>Click the link below to reset your password:</p><p><a href="${url}">Reset Password</a></p>`,
      });
    },
  },
  plugins: [organization()],
});

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
}

export async function requireSessionUser(headers: Headers): Promise<AuthenticatedUser> {
  const session = await auth.api.getSession({ headers });
  if (!session?.user) {
    throw new AppError('UNAUTHORIZED', 'Authentication required', 401);
  }
  return {
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
  };
}
