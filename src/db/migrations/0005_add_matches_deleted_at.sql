ALTER TABLE "matches" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "matches_team_deleted_idx" ON "matches" USING btree ("team_id","deleted_at");