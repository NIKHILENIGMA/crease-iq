CREATE TYPE "public"."extra_type" AS ENUM('none', 'wide', 'no_ball', 'bye', 'leg_bye');--> statement-breakpoint
CREATE TYPE "public"."wicket_type" AS ENUM('none', 'bowled', 'caught', 'lbw', 'run_out', 'stumped', 'hit_wicket', 'retired_hurt');--> statement-breakpoint
CREATE TABLE "deliveries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"innings_id" uuid NOT NULL,
	"client_event_id" uuid NOT NULL,
	"sequence_number" integer NOT NULL,
	"over_number" integer NOT NULL,
	"ball_in_over" integer NOT NULL,
	"striker_squad_id" uuid NOT NULL,
	"non_striker_squad_id" uuid NOT NULL,
	"bowler_squad_id" uuid NOT NULL,
	"runs_batter" integer DEFAULT 0 NOT NULL,
	"runs_extras" integer DEFAULT 0 NOT NULL,
	"extra_type" "extra_type" DEFAULT 'none' NOT NULL,
	"wicket_type" "wicket_type" DEFAULT 'none' NOT NULL,
	"dismissed_squad_id" uuid,
	"fielder_squad_id" uuid,
	"is_legal_delivery" boolean NOT NULL,
	"is_deleted" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "deliveries_runs_batter_chk" CHECK ("deliveries"."runs_batter" >= 0),
	CONSTRAINT "deliveries_runs_extras_chk" CHECK ("deliveries"."runs_extras" >= 0)
);
--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_innings_id_innings_id_fk" FOREIGN KEY ("innings_id") REFERENCES "public"."innings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_striker_squad_id_match_squads_id_fk" FOREIGN KEY ("striker_squad_id") REFERENCES "public"."match_squads"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_non_striker_squad_id_match_squads_id_fk" FOREIGN KEY ("non_striker_squad_id") REFERENCES "public"."match_squads"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_bowler_squad_id_match_squads_id_fk" FOREIGN KEY ("bowler_squad_id") REFERENCES "public"."match_squads"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_dismissed_squad_id_match_squads_id_fk" FOREIGN KEY ("dismissed_squad_id") REFERENCES "public"."match_squads"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "deliveries" ADD CONSTRAINT "deliveries_fielder_squad_id_match_squads_id_fk" FOREIGN KEY ("fielder_squad_id") REFERENCES "public"."match_squads"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "deliveries_client_event_id_uidx" ON "deliveries" USING btree ("client_event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "deliveries_innings_sequence_uidx" ON "deliveries" USING btree ("innings_id","sequence_number");--> statement-breakpoint
CREATE INDEX "deliveries_innings_seq_idx" ON "deliveries" USING btree ("innings_id","sequence_number");--> statement-breakpoint
CREATE INDEX "deliveries_striker_idx" ON "deliveries" USING btree ("striker_squad_id");--> statement-breakpoint
CREATE INDEX "deliveries_bowler_idx" ON "deliveries" USING btree ("bowler_squad_id");--> statement-breakpoint
CREATE INDEX "deliveries_fielder_idx" ON "deliveries" USING btree ("fielder_squad_id");