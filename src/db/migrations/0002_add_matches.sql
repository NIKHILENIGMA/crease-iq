CREATE TYPE "public"."innings_side" AS ENUM('home', 'away', 'squad_a', 'squad_b');--> statement-breakpoint
CREATE TYPE "public"."match_status" AS ENUM('scheduled', 'live', 'completed', 'abandoned');--> statement-breakpoint
CREATE TYPE "public"."match_type" AS ENUM('external', 'intra_squad');--> statement-breakpoint
CREATE TABLE "innings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"match_id" uuid NOT NULL,
	"innings_number" integer NOT NULL,
	"batting_side" "innings_side" NOT NULL,
	"bowling_side" "innings_side" NOT NULL,
	"total_runs" integer DEFAULT 0 NOT NULL,
	"total_wickets" integer DEFAULT 0 NOT NULL,
	"legal_balls" integer DEFAULT 0 NOT NULL,
	"is_completed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "innings_number_chk" CHECK ("innings"."innings_number" IN (1, 2))
);
--> statement-breakpoint
CREATE TABLE "match_phases" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"match_id" uuid NOT NULL,
	"name" text NOT NULL,
	"start_over" integer NOT NULL,
	"end_over" integer NOT NULL,
	"sort_order" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "match_phases_overs_chk" CHECK ("match_phases"."start_over" >= 1 AND "match_phases"."end_over" >= "match_phases"."start_over")
);
--> statement-breakpoint
CREATE TABLE "match_squads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"match_id" uuid NOT NULL,
	"side" "innings_side" NOT NULL,
	"player_profile_id" uuid,
	"placeholder_name" text,
	"batting_order" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "match_squads_player_or_placeholder_chk" CHECK ("match_squads"."player_profile_id" IS NOT NULL OR "match_squads"."placeholder_name" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "matches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"team_id" text NOT NULL,
	"title" text NOT NULL,
	"match_type" "match_type" NOT NULL,
	"opponent_name" text,
	"overs_limit" integer NOT NULL,
	"status" "match_status" DEFAULT 'scheduled' NOT NULL,
	"match_date" date NOT NULL,
	"created_by" text NOT NULL,
	"ended_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "matches_overs_limit_chk" CHECK ("matches"."overs_limit" BETWEEN 1 AND 100)
);
--> statement-breakpoint
ALTER TABLE "innings" ADD CONSTRAINT "innings_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_phases" ADD CONSTRAINT "match_phases_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_squads" ADD CONSTRAINT "match_squads_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_squads" ADD CONSTRAINT "match_squads_player_profile_id_player_profiles_id_fk" FOREIGN KEY ("player_profile_id") REFERENCES "public"."player_profiles"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_team_id_organization_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_ended_by_user_id_fk" FOREIGN KEY ("ended_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "innings_match_number_uidx" ON "innings" USING btree ("match_id","innings_number");--> statement-breakpoint
CREATE INDEX "innings_match_id_idx" ON "innings" USING btree ("match_id");--> statement-breakpoint
CREATE INDEX "match_phases_match_sort_idx" ON "match_phases" USING btree ("match_id","sort_order");--> statement-breakpoint
CREATE INDEX "match_squads_match_side_idx" ON "match_squads" USING btree ("match_id","side");--> statement-breakpoint
CREATE INDEX "matches_team_date_idx" ON "matches" USING btree ("team_id","match_date");--> statement-breakpoint
CREATE INDEX "matches_team_status_idx" ON "matches" USING btree ("team_id","status");