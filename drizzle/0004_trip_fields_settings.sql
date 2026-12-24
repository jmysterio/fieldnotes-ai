CREATE TYPE "public"."board_stage" AS ENUM('completed', 'editing', 'ready', 'posted');--> statement-breakpoint
CREATE TYPE "public"."trip_status" AS ENUM('planned', 'completed');--> statement-breakpoint
CREATE TABLE "settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "destinations" ADD COLUMN "research" text;--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "status" "trip_status" DEFAULT 'planned' NOT NULL;--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "board_stage" "board_stage";--> statement-breakpoint
ALTER TABLE "trips" ADD COLUMN "ride_report" text;
--> statement-breakpoint
INSERT INTO "settings" ("key", "value") VALUES ('ai_enabled', 'false') ON CONFLICT DO NOTHING;
