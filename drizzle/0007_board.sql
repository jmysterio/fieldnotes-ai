CREATE TYPE "public"."checklist_kind" AS ENUM('edit', 'upload');--> statement-breakpoint
CREATE TYPE "public"."checklist_state" AS ENUM('todo', 'done', 'skipped');--> statement-breakpoint
CREATE TABLE "checklist_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trip_id" uuid NOT NULL,
	"kind" "checklist_kind" NOT NULL,
	"code" text NOT NULL,
	"label" text NOT NULL,
	"position" integer NOT NULL,
	"state" "checklist_state" DEFAULT 'todo' NOT NULL,
	"file_location" text DEFAULT '' NOT NULL,
	"post_url" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "checklist_items_trip_code" UNIQUE("trip_id","code")
);
--> statement-breakpoint
CREATE TABLE "trip_workflow" (
	"trip_id" uuid PRIMARY KEY NOT NULL,
	"manual_stage" "board_stage"
);
--> statement-breakpoint
ALTER TABLE "checklist_items" ADD CONSTRAINT "checklist_items_trip_id_trips_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_workflow" ADD CONSTRAINT "trip_workflow_trip_id_trips_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("id") ON DELETE cascade ON UPDATE no action;