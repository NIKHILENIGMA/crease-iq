CREATE TYPE "public"."playing_role" AS ENUM('batsman', 'bowler', 'all_rounder', 'wicketkeeper');--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "playing_role" "playing_role";--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "batting_style" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "bowling_style" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "email_notifications_enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "player_profiles" ADD COLUMN "playing_role" "playing_role";