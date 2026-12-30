import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { organization, playingRoleEnum, user } from './auth';

export const teamInviteLinks = pgTable(
  'team_invite_links',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    teamId: text('team_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    createdBy: text('created_by')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('team_invite_links_token_hash_uidx').on(table.tokenHash),
    index('team_invite_links_team_id_idx').on(table.teamId),
  ],
);

export const playerProfiles = pgTable(
  'player_profiles',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    teamId: text('team_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    userId: text('user_id').references(() => user.id, { onDelete: 'set null' }),
    displayName: text('display_name').notNull(),
    jerseyNumber: integer('jersey_number'),
    playingRole: playingRoleEnum('playing_role'),
    battingStyle: text('batting_style'),
    bowlingStyle: text('bowling_style'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('player_profiles_team_user_uidx')
      .on(table.teamId, table.userId)
      .where(sql`${table.userId} IS NOT NULL`),
    index('player_profiles_team_active_idx').on(table.teamId, table.isActive),
    index('player_profiles_user_id_idx').on(table.userId),
  ],
);

export const playerClaimTokens = pgTable(
  'player_claim_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    playerProfileId: uuid('player_profile_id')
      .notNull()
      .references(() => playerProfiles.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('player_claim_tokens_token_hash_uidx').on(table.tokenHash),
    index('player_claim_tokens_profile_id_idx').on(table.playerProfileId),
  ],
);

export const teamEvents = pgTable(
  'team_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    teamId: text('team_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    venue: text('venue').notNull(),
    eventAt: timestamp('event_at', { withTimezone: true }).notNull(),
    createdBy: text('created_by')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('team_events_team_event_at_idx').on(table.teamId, table.eventAt)],
);

export const teamEmailLogs = pgTable(
  'team_email_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    teamId: text('team_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    senderUserId: text('sender_user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    subject: text('subject').notNull(),
    body: text('body').notNull(),
    recipientCount: integer('recipient_count').notNull(),
    recipientEmails: jsonb('recipient_emails').$type<string[]>().notNull(),
    status: text('status').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('team_email_logs_recipient_count_check', sql`${table.recipientCount} >= 0`),
    index('team_email_logs_team_created_idx').on(table.teamId, table.createdAt.desc()),
  ],
);
