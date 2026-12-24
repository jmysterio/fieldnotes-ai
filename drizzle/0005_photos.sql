CREATE TABLE "photo_camera_meta" (
	"photo_id" uuid PRIMARY KEY NOT NULL,
	"captured_at" timestamp,
	"make" text,
	"model" text
);
--> statement-breakpoint
CREATE TABLE "photo_corrections" (
	"photo_id" uuid PRIMARY KEY NOT NULL,
	"time_offset_minutes" integer DEFAULT 0 NOT NULL,
	"note" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trip_id" uuid NOT NULL,
	"stop_id" uuid,
	"original_filename" text NOT NULL,
	"sha256" text NOT NULL,
	"mime" text NOT NULL,
	"original_bytes" integer NOT NULL,
	"stored_bytes" integer NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "photos_sha256_unique" UNIQUE("sha256")
);
--> statement-breakpoint
ALTER TABLE "photo_camera_meta" ADD CONSTRAINT "photo_camera_meta_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photo_corrections" ADD CONSTRAINT "photo_corrections_photo_id_photos_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."photos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_trip_id_trips_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "photos" ADD CONSTRAINT "photos_stop_id_trip_stops_id_fk" FOREIGN KEY ("stop_id") REFERENCES "public"."trip_stops"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "photos_trip_id_idx" ON "photos" USING btree ("trip_id");--> statement-breakpoint
CREATE INDEX "photos_stop_id_idx" ON "photos" USING btree ("stop_id");