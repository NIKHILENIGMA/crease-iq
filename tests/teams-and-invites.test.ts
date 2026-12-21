import { describe, expect, it } from 'vitest';
import { AppError } from '../src/lib/http/envelope';
import {
  computeInviteExpiry,
  hashInviteToken,
  isTokenExpired,
} from '../src/lib/services/invite.service';
import { assertCanChangeRole, isValidTeamRole } from '../src/lib/services/team.service';
import {
  acceptInviteSchema,
  createInviteSchema,
  createTeamSchema,
} from '../src/lib/validators/teams';

describe('Team role & last-coach guards', () => {
  it('validates supported team roles', () => {
    expect(isValidTeamRole('coach')).toBe(true);
    expect(isValidTeamRole('scorer')).toBe(true);
    expect(isValidTeamRole('player')).toBe(true);
    expect(isValidTeamRole('admin')).toBe(false);
  });

  it('blocks demoting the last remaining coach with 409 CONFLICT', () => {
    expect(() => assertCanChangeRole('coach', 'scorer', 1)).toThrow(AppError);
    try {
      assertCanChangeRole('coach', 'player', 1);
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect((error as AppError).status).toBe(409);
      expect((error as AppError).code).toBe('CONFLICT');
    }
  });

  it('allows demoting a coach when at least two coaches exist', () => {
    expect(() => assertCanChangeRole('coach', 'scorer', 2)).not.toThrow();
    expect(() => assertCanChangeRole('player', 'scorer', 1)).not.toThrow();
  });
});

describe('Invite & claim token helpers', () => {
  it('hashes raw tokens deterministically with SHA-256', () => {
    const hashA = hashInviteToken('sample-token-123');
    const hashB = hashInviteToken('sample-token-123');
    const hashC = hashInviteToken('different-token-456');

    expect(hashA).toBe(hashB);
    expect(hashA).not.toBe(hashC);
    expect(hashA).toHaveLength(64);
  });

  it('computes 7-day expiry and detects expired tokens', () => {
    const now = new Date('2026-12-22T00:00:00.000Z');
    const expiry = computeInviteExpiry(now);

    expect(expiry.getTime() - now.getTime()).toBe(7 * 24 * 60 * 60 * 1000);
    expect(isTokenExpired(expiry, now)).toBe(false);
    expect(isTokenExpired(expiry, new Date('2026-12-29T00:00:00.000Z'))).toBe(true);
  });
});

describe('Team & invite Zod schemas', () => {
  it('requires playerProfileId when type is player_claim', () => {
    const missingProfile = createInviteSchema.safeParse({ type: 'player_claim' });
    expect(missingProfile.success).toBe(false);

    const validClaim = createInviteSchema.safeParse({
      type: 'player_claim',
      playerProfileId: '550e8400-e29b-41d4-a716-446655440000',
    });
    expect(validClaim.success).toBe(true);

    const validJoin = createInviteSchema.safeParse({ type: 'team_join' });
    expect(validJoin.success).toBe(true);
  });

  it('validates team creation and invite acceptance payloads', () => {
    expect(createTeamSchema.safeParse({ name: 'A' }).success).toBe(false);
    expect(
      createTeamSchema.safeParse({
        name: 'Mumbai Strikers',
        logoUrl: 'https://res.cloudinary.com/demo/image/upload/logo.png',
      }).success,
    ).toBe(true);
    expect(acceptInviteSchema.safeParse({ token: 'short' }).success).toBe(false);
  });
});
