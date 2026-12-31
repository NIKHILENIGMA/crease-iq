import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../src/lib/http/envelope';
import { sendTeamEmailSchema } from '../src/lib/validators/emails';

const mockSelectLimit = vi.fn();
const mockSelectOrderBy = vi.fn();
const mockInnerJoinWhere = vi.fn();
const mockInsertValues = vi.fn();
const mockInsertReturning = vi.fn();
const mockResendSend = vi.fn();

vi.mock('resend', () => ({
  Resend: class MockResend {
    emails = {
      send: mockResendSend,
    };
  },
}));

vi.mock('@/db', () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: mockSelectLimit,
          orderBy: mockSelectOrderBy,
        }),
        innerJoin: () => ({
          where: mockInnerJoinWhere,
        }),
      }),
    }),
    insert: () => ({
      values: (vals: unknown) => {
        mockInsertValues(vals);
        return {
          returning: mockInsertReturning,
        };
      },
    }),
  },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('Team emails Zod validation', () => {
  it('validates sendTeamEmailSchema with all or specific recipientUserIds', () => {
    expect(
      sendTeamEmailSchema.safeParse({
        subject: 'Match Reporting Time',
        body: 'Report by 7:30 AM at the main gate.',
        recipientUserIds: 'all',
      }).success,
    ).toBe(true);

    expect(
      sendTeamEmailSchema.safeParse({
        subject: 'Bowling Plan',
        body: 'Focus on yorkers at the death.',
        recipientUserIds: ['user-1', 'user-2'],
      }).success,
    ).toBe(true);

    expect(
      sendTeamEmailSchema.safeParse({
        subject: 'A',
        body: 'Short',
        recipientUserIds: 'all',
      }).success,
    ).toBe(false);

    expect(
      sendTeamEmailSchema.safeParse({
        subject: 'Valid Subject',
        body: 'Valid message body.',
        recipientUserIds: [],
      }).success,
    ).toBe(false);
  });
});

describe('Team emails RBAC, opt-out filtering & logging', () => {
  it('blocks non-coach members from listing or sending team emails', async () => {
    mockSelectLimit.mockResolvedValueOnce([{ role: 'player' }]);

    const { listTeamEmailLogs, sendTeamEmail } = await import('../src/lib/services/email.service');

    await expect(listTeamEmailLogs('team-1', 'user-player')).rejects.toThrow(AppError);

    mockSelectLimit.mockResolvedValueOnce([{ role: 'scorer' }]);

    await expect(
      sendTeamEmail('team-1', 'user-scorer', {
        subject: 'Practice Update',
        body: 'Nets moved to 6 PM.',
        recipientUserIds: 'all',
      }),
    ).rejects.toThrow(AppError);
  });

  it('filters out opted-out users, sends via Resend, and logs to team_email_logs', async () => {
    vi.stubEnv('RESEND_API_KEY', 're_test_123');
    vi.stubEnv('RESEND_FROM_EMAIL', 'noreply@creaseiq.app');

    // 1. requireTeamRole -> coach
    // 2. organization lookup -> team name
    mockSelectLimit
      .mockResolvedValueOnce([{ role: 'coach' }])
      .mockResolvedValueOnce([{ id: 'team-1', name: 'Mumbai Strikers' }]);

    mockInnerJoinWhere.mockResolvedValueOnce([
      { userId: 'u1', email: 'player1@example.com', emailNotificationsEnabled: true },
      { userId: 'u2', email: 'player2@example.com', emailNotificationsEnabled: false },
      { userId: 'u3', email: 'player3@example.com', emailNotificationsEnabled: true },
    ]);

    mockResendSend.mockResolvedValueOnce({ data: { id: 'email_123' }, error: null });

    const createdAt = new Date('2026-12-31T10:00:00.000Z');
    mockInsertReturning.mockResolvedValueOnce([
      {
        id: 'log-1',
        teamId: 'team-1',
        senderUserId: 'coach-1',
        subject: 'Match Reporting Time',
        body: 'Report by 7:30 AM.',
        recipientCount: 2,
        recipientEmails: ['player1@example.com', 'player3@example.com'],
        status: 'sent',
        createdAt,
      },
    ]);

    const { sendTeamEmail } = await import('../src/lib/services/email.service');
    const result = await sendTeamEmail('team-1', 'coach-1', {
      subject: 'Match Reporting Time',
      body: 'Report by 7:30 AM.',
      recipientUserIds: 'all',
    });

    expect(mockResendSend).toHaveBeenCalledTimes(1);
    expect(mockResendSend).toHaveBeenCalledWith(
      expect.objectContaining({
        from: 'noreply@creaseiq.app',
        bcc: ['player1@example.com', 'player3@example.com'],
        subject: '[Mumbai Strikers] Match Reporting Time',
      }),
    );

    expect(mockInsertValues).toHaveBeenCalledWith(
      expect.objectContaining({
        teamId: 'team-1',
        senderUserId: 'coach-1',
        recipientCount: 2,
        recipientEmails: ['player1@example.com', 'player3@example.com'],
        status: 'sent',
      }),
    );

    expect(result.sentCount).toBe(2);
    expect(result.skippedOptOutCount).toBe(1);
    expect(result.log.status).toBe('sent');
  });

  it('skips Resend and logs status skipped when all targeted users opted out', async () => {
    mockSelectLimit
      .mockResolvedValueOnce([{ role: 'coach' }])
      .mockResolvedValueOnce([{ id: 'team-1', name: 'Mumbai Strikers' }]);

    mockInnerJoinWhere.mockResolvedValueOnce([
      { userId: 'u2', email: 'player2@example.com', emailNotificationsEnabled: false },
    ]);

    const createdAt = new Date('2026-12-31T10:05:00.000Z');
    mockInsertReturning.mockResolvedValueOnce([
      {
        id: 'log-2',
        teamId: 'team-1',
        senderUserId: 'coach-1',
        subject: 'Opt-out check',
        body: 'No one receives this.',
        recipientCount: 0,
        recipientEmails: [],
        status: 'skipped',
        createdAt,
      },
    ]);

    const { sendTeamEmail } = await import('../src/lib/services/email.service');
    const result = await sendTeamEmail('team-1', 'coach-1', {
      subject: 'Opt-out check',
      body: 'No one receives this.',
      recipientUserIds: ['u2'],
    });

    expect(mockResendSend).not.toHaveBeenCalled();
    expect(result.sentCount).toBe(0);
    expect(result.skippedOptOutCount).toBe(1);
    expect(result.log.status).toBe('skipped');
  });

  it('lists team email logs for coach', async () => {
    mockSelectLimit.mockResolvedValueOnce([{ role: 'coach' }]);
    mockSelectOrderBy.mockResolvedValueOnce([
      {
        id: 'log-1',
        teamId: 'team-1',
        senderUserId: 'coach-1',
        subject: 'Match Reporting Time',
        body: 'Report by 7:30 AM.',
        recipientCount: 2,
        recipientEmails: ['player1@example.com', 'player3@example.com'],
        status: 'sent',
        createdAt: new Date('2026-12-31T10:00:00.000Z'),
      },
    ]);

    const { listTeamEmailLogs } = await import('../src/lib/services/email.service');
    const result = await listTeamEmailLogs('team-1', 'coach-1');

    expect(result.logs).toHaveLength(1);
    expect(result.logs[0]?.subject).toBe('Match Reporting Time');
    expect(result.logs[0]?.recipientCount).toBe(2);
  });
});
