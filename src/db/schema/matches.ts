import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { organization, user } from './auth';
import { playerProfiles } from './teams';

export const matchTypeEnum = pgEnum('match_type', ['external', 'intra_squad']);

export const matchStatusEnum = pgEnum('match_status', [
  'scheduled',
  'live',
  'completed',
  'abandoned',
]);

export const inningsSideEnum = pgEnum('innings_side', ['home', 'away', 'squad_a', 'squad_b']);

export const matches = pgTable(
  'matches',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    teamId: text('team_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    matchType: matchTypeEnum('match_type').notNull(),
    opponentName: text('opponent_name'),
    oversLimit: integer('overs_limit').notNull(),
    status: matchStatusEnum('status').notNull().default('scheduled'),
    matchDate: date('match_date').notNull(),
    createdBy: text('created_by')
      .notNull()
      .references(() => user.id, { onDelete: 'restrict' }),
    endedBy: text('ended_by').references(() => user.id, { onDelete: 'set null' }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check('matches_overs_limit_chk', sql`${table.oversLimit} BETWEEN 1 AND 100`),
    index('matches_team_date_idx').on(table.teamId, table.matchDate),
    index('matches_team_status_idx').on(table.teamId, table.status),
    index('matches_team_deleted_idx').on(table.teamId, table.deletedAt),
  ],
);

export const matchPhases = pgTable(
  'match_phases',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    matchId: uuid('match_id')
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    startOver: integer('start_over').notNull(),
    endOver: integer('end_over').notNull(),
    sortOrder: integer('sort_order').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'match_phases_overs_chk',
      sql`${table.startOver} >= 1 AND ${table.endOver} >= ${table.startOver}`,
    ),
    index('match_phases_match_sort_idx').on(table.matchId, table.sortOrder),
  ],
);

export const matchSquads = pgTable(
  'match_squads',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    matchId: uuid('match_id')
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    side: inningsSideEnum('side').notNull(),
    playerProfileId: uuid('player_profile_id').references(() => playerProfiles.id, {
      onDelete: 'restrict',
    }),
    placeholderName: text('placeholder_name'),
    battingOrder: integer('batting_order'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      'match_squads_player_or_placeholder_chk',
      sql`${table.playerProfileId} IS NOT NULL OR ${table.placeholderName} IS NOT NULL`,
    ),
    index('match_squads_match_side_idx').on(table.matchId, table.side),
  ],
);

export const innings = pgTable(
  'innings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    matchId: uuid('match_id')
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    inningsNumber: integer('innings_number').notNull(),
    battingSide: inningsSideEnum('batting_side').notNull(),
    bowlingSide: inningsSideEnum('bowling_side').notNull(),
    totalRuns: integer('total_runs').notNull().default(0),
    totalWickets: integer('total_wickets').notNull().default(0),
    legalBalls: integer('legal_balls').notNull().default(0),
    isCompleted: boolean('is_completed').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('innings_match_number_uidx').on(table.matchId, table.inningsNumber),
    check('innings_number_chk', sql`${table.inningsNumber} IN (1, 2)`),
    index('innings_match_id_idx').on(table.matchId),
  ],
);
