import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { innings, matchSquads } from './matches';

export const extraTypeEnum = pgEnum('extra_type', ['none', 'wide', 'no_ball', 'bye', 'leg_bye']);

export const wicketTypeEnum = pgEnum('wicket_type', [
  'none',
  'bowled',
  'caught',
  'lbw',
  'run_out',
  'stumped',
  'hit_wicket',
  'retired_hurt',
]);

export const deliveries = pgTable(
  'deliveries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    inningsId: uuid('innings_id')
      .notNull()
      .references(() => innings.id, { onDelete: 'cascade' }),
    clientEventId: uuid('client_event_id').notNull(),
    sequenceNumber: integer('sequence_number').notNull(),
    overNumber: integer('over_number').notNull(),
    ballInOver: integer('ball_in_over').notNull(),
    strikerSquadId: uuid('striker_squad_id')
      .notNull()
      .references(() => matchSquads.id, { onDelete: 'restrict' }),
    nonStrikerSquadId: uuid('non_striker_squad_id')
      .notNull()
      .references(() => matchSquads.id, { onDelete: 'restrict' }),
    bowlerSquadId: uuid('bowler_squad_id')
      .notNull()
      .references(() => matchSquads.id, { onDelete: 'restrict' }),
    runsBatter: integer('runs_batter').notNull().default(0),
    runsExtras: integer('runs_extras').notNull().default(0),
    extraType: extraTypeEnum('extra_type').notNull().default('none'),
    wicketType: wicketTypeEnum('wicket_type').notNull().default('none'),
    dismissedSquadId: uuid('dismissed_squad_id').references(() => matchSquads.id, {
      onDelete: 'restrict',
    }),
    fielderSquadId: uuid('fielder_squad_id').references(() => matchSquads.id, {
      onDelete: 'restrict',
    }),
    isLegalDelivery: boolean('is_legal_delivery').notNull(),
    isDeleted: boolean('is_deleted').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('deliveries_client_event_id_uidx').on(table.clientEventId),
    uniqueIndex('deliveries_innings_sequence_uidx').on(table.inningsId, table.sequenceNumber),
    check('deliveries_runs_batter_chk', sql`${table.runsBatter} >= 0`),
    check('deliveries_runs_extras_chk', sql`${table.runsExtras} >= 0`),
    index('deliveries_innings_seq_idx').on(table.inningsId, table.sequenceNumber),
    index('deliveries_striker_idx').on(table.strikerSquadId),
    index('deliveries_bowler_idx').on(table.bowlerSquadId),
    index('deliveries_fielder_idx').on(table.fielderSquadId),
  ],
);
