CREATE TABLE "team_email_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"team_id" text NOT NULL,
	"sender_user_id" text NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"recipient_count" integer NOT NULL,
	"recipient_emails" jsonb NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "team_email_logs_recipient_count_check" CHECK ("team_email_logs"."recipient_count" >= 0)
);
--> statement-breakpoint
ALTER TABLE "team_email_logs" ADD CONSTRAINT "team_email_logs_team_id_organization_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_email_logs" ADD CONSTRAINT "team_email_logs_sender_user_id_user_id_fk" FOREIGN KEY ("sender_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "team_email_logs_team_created_idx" ON "team_email_logs" USING btree ("team_id","created_at" DESC NULLS LAST);