import { and, desc, eq, inArray } from 'drizzle-orm';
import { Resend } from 'resend';
import { db } from '@/db';
import { member, organization, teamEmailLogs, user } from '@/db/schema';
import { AppError } from '@/lib/http/envelope';
import { requireTeamRole } from '@/lib/services/team.service';
import type {
  ListTeamEmailLogsResponseDto,
  SendTeamEmailInput,
  SendTeamEmailResponseDto,
  TeamEmailLogDto,
} from '@/lib/validators/emails';

function toTeamEmailLogDto(row: typeof teamEmailLogs.$inferSelect): TeamEmailLogDto {
  return {
    id: row.id,
    subject: row.subject,
    body: row.body,
    recipientCount: row.recipientCount,
    recipientEmails: row.recipientEmails,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
  };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function buildEmailHtml(teamName: string, subject: string, body: string): string {
  const safeTeam = escapeHtml(teamName);
  const safeSubject = escapeHtml(subject);
  const safeBody = escapeHtml(body).replaceAll('\n', '<br />');

  return [
    '<div style="font-family: Inter, Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #18181b;">',
    `  <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #e11d48; font-weight: 600; margin-bottom: 8px;">${safeTeam} · CreaseIQ</p>`,
    `  <h2 style="font-size: 20px; margin: 0 0 16px;">${safeSubject}</h2>`,
    `  <div style="font-size: 15px; line-height: 1.6; color: #27272a; margin-bottom: 24px;">${safeBody}</div>`,
    '  <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0 12px;" />',
    '  <p style="font-size: 12px; color: #71717a; margin: 0;">This is a one-way team announcement sent via CreaseIQ. Please do not reply to this email.</p>',
    '</div>',
  ].join('\n');
}

export async function listTeamEmailLogs(
  teamId: string,
  callerUserId: string,
): Promise<ListTeamEmailLogsResponseDto> {
  await requireTeamRole(teamId, callerUserId, ['coach']);

  const rows = await db
    .select()
    .from(teamEmailLogs)
    .where(eq(teamEmailLogs.teamId, teamId))
    .orderBy(desc(teamEmailLogs.createdAt));

  return {
    logs: rows.map(toTeamEmailLogDto),
  };
}

export async function sendTeamEmail(
  teamId: string,
  callerUserId: string,
  input: SendTeamEmailInput,
): Promise<SendTeamEmailResponseDto> {
  await requireTeamRole(teamId, callerUserId, ['coach']);

  const [team] = await db
    .select({ id: organization.id, name: organization.name })
    .from(organization)
    .where(eq(organization.id, teamId))
    .limit(1);

  if (!team) {
    throw new AppError('NOT_FOUND', 'Team not found', 404);
  }

  const recipientFilter =
    input.recipientUserIds === 'all'
      ? eq(member.organizationId, teamId)
      : and(eq(member.organizationId, teamId), inArray(member.userId, input.recipientUserIds));

  const targetMembers = await db
    .select({
      userId: user.id,
      email: user.email,
      emailNotificationsEnabled: user.emailNotificationsEnabled,
    })
    .from(member)
    .innerJoin(user, eq(member.userId, user.id))
    .where(recipientFilter);

  if (targetMembers.length === 0) {
    throw new AppError(
      'VALIDATION_ERROR',
      'No matching team members found for selected recipients',
      400,
    );
  }

  const optedInMembers = targetMembers.filter((m) => m.emailNotificationsEnabled);
  const skippedOptOutCount = targetMembers.length - optedInMembers.length;
  const recipientEmails = Array.from(new Set(optedInMembers.map((m) => m.email)));

  let status = recipientEmails.length > 0 ? 'sent' : 'skipped';

  if (recipientEmails.length > 0) {
    const resendApiKey = process.env.RESEND_API_KEY;
    const resendFromEmail = process.env.RESEND_FROM_EMAIL ?? 'noreply@creaseiq.app';

    if (!resendApiKey) {
      throw new AppError(
        'INTERNAL_ERROR',
        'Email service is not configured (missing RESEND_API_KEY)',
        500,
      );
    }

    const resend = new Resend(resendApiKey);
    const { error } = await resend.emails.send({
      from: resendFromEmail,
      to: recipientEmails.length === 1 ? recipientEmails : resendFromEmail,
      bcc: recipientEmails.length > 1 ? recipientEmails : undefined,
      subject: `[${team.name}] ${input.subject}`,
      text: `${input.body}\n\n---\nThis is a one-way team announcement sent via CreaseIQ. Please do not reply.`,
      html: buildEmailHtml(team.name, input.subject, input.body),
    });

    if (error) {
      status = 'failed';
      await db.insert(teamEmailLogs).values({
        teamId,
        senderUserId: callerUserId,
        subject: input.subject,
        body: input.body,
        recipientCount: recipientEmails.length,
        recipientEmails,
        status,
      });

      throw new AppError('INTERNAL_ERROR', error.message || 'Failed to send team email', 502);
    }
  }

  const [createdLog] = await db
    .insert(teamEmailLogs)
    .values({
      teamId,
      senderUserId: callerUserId,
      subject: input.subject,
      body: input.body,
      recipientCount: recipientEmails.length,
      recipientEmails,
      status,
    })
    .returning();

  if (!createdLog) {
    throw new AppError('INTERNAL_ERROR', 'Failed to record team email log', 500);
  }

  return {
    log: toTeamEmailLogDto(createdLog),
    sentCount: recipientEmails.length,
    skippedOptOutCount,
  };
}
