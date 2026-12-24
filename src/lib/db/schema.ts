import { boolean, date, doublePrecision, index, integer, jsonb, pgEnum, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import type { Review } from "@/lib/drafts/answer";

// The cookie holds a random token; only its SHA-256 is stored, so a DB leak can't be replayed as a login.
export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const tripStatus = pgEnum("trip_status", ["planned", "completed"]);
export const boardStage = pgEnum("board_stage", ["completed", "editing", "ready", "posted"]);

export const trips = pgTable("trips", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  tripDate: date("trip_date"),
  notes: text("notes").notNull().default(""),
  // A link from Google Maps' Share button (or another route app); "" when there's none.
  routeUrl: text("route_url").notNull().default(""),
  status: tripStatus("status").notNull().default("planned"),
  // Not used by the board: it works the stage out from the checklist, and trip_workflow keeps the owner's own move.
  boardStage: boardStage("board_stage"),
  // What happened on the ride, written afterwards. Null until there is one.
  rideReport: text("ride_report"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const destinations = pgTable("destinations", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  town: text("town").notNull().default(""),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  // Private places (a friend's house, say) never go into exports, AI input or map requests.
  // The owner's home is never stored at all, not even as a private place (see home-guard.ts).
  isPrivate: boolean("is_private").notNull().default(false),
  notes: text("notes").notNull().default(""),
  // What the owner gathered about the place before riding. Null until there is some.
  research: text("research"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Stops are listed by position. Gaps are fine (after a delete); the page numbers them 1, 2, 3.
export const tripStops = pgTable("trip_stops", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  destinationId: uuid("destination_id").notNull().references(() => destinations.id, { onDelete: "restrict" }),
  position: integer("position").notNull(),
});

// Shots to get at a stop on this trip ("falls from the lower deck, bike in frame"), listed oldest first.
// They belong to the stop, not the place, so the same place can have different shots on different trips.
export const shots = pgTable("shots", {
  id: uuid("id").primaryKey().defaultRandom(),
  stopId: uuid("stop_id").notNull().references(() => tripStops.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  done: boolean("done").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sourceReferences = pgTable("source_references", {
  id: uuid("id").primaryKey().defaultRandom(),
  destinationId: uuid("destination_id").notNull().references(() => destinations.id, { onDelete: "cascade" }),
  url: text("url").notNull(),
  note: text("note").notNull().default(""),
  checkedOn: date("checked_on").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Two small copies of each photo live in PHOTO_DATA_DIR, named by its id. The original is never kept.
// A row goes in only once both files are there, so every row is a finished photo.
export const photos = pgTable("photos", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id")
    .notNull()
    .references(() => trips.id, { onDelete: "cascade" }),
  // Null means "Between stops".
  stopId: uuid("stop_id").references(() => tripStops.id, { onDelete: "set null" }),
  originalFilename: text("original_filename").notNull(),
  sha256: text("sha256").notNull().unique(),
  mime: text("mime").notNull(),
  originalBytes: integer("original_bytes").notNull(),
  storedBytes: integer("stored_bytes").notNull(),
  // Of the display copy, already turned upright.
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  // The owner's pick. A trip's first favorite is its cover picture.
  favorite: boolean("favorite").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("photos_trip_id_idx").on(t.tripId), index("photos_stop_id_idx").on(t.stopId)]);

// What the camera wrote. Never changed after the upload. No GPS and no raw EXIF, on purpose (owner, 2026-12-24).
export const photoCameraMeta = pgTable("photo_camera_meta", {
  photoId: uuid("photo_id")
    .primaryKey()
    .references(() => photos.id, { onDelete: "cascade" }),
  // The camera's own clock, with no time zone, because cameras rarely say which one it was.
  capturedAt: timestamp("captured_at", { mode: "string" }),
  make: text("make"),
  model: text("model"),
});

// The owner's fixes, kept apart so the camera's facts stay as they were.
export const photoCorrections = pgTable("photo_corrections", {
  photoId: uuid("photo_id")
    .primaryKey()
    .references(() => photos.id, { onDelete: "cascade" }),
  timeOffsetMinutes: integer("time_offset_minutes").notNull().default(0),
  note: text("note").notNull().default(""),
});

// One row per trip that has been completed at least once. Its row means the checklist was already made.
export const tripWorkflow = pgTable("trip_workflow", {
  tripId: uuid("trip_id")
    .primaryKey()
    .references(() => trips.id, { onDelete: "cascade" }),
  // Where the owner put the card. Null means the checklist decides.
  manualStage: boardStage("manual_stage"),
});

export const itemKind = pgEnum("checklist_kind", ["edit", "upload"]);
export const itemState = pgEnum("checklist_state", ["todo", "done", "skipped"]);

// A trip's own list. Names and order are copied from the defaults, so later changes to those don't touch it.
export const checklistItems = pgTable("checklist_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  kind: itemKind("kind").notNull(),
  code: text("code").notNull(),
  label: text("label").notNull(),
  position: integer("position").notNull(),
  state: itemState("state").notNull().default("todo"),
  // Where the owner keeps the file. Only ever shown, never opened or fetched.
  fileLocation: text("file_location").notNull().default(""),
  postUrl: text("post_url").notNull().default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (t) => [unique("checklist_items_trip_code").on(t.tripId, t.code)]);

export const draftSource = pgEnum("draft_source", ["mock", "manual_paste", "api"]);

// What an AI wrote, never changed afterwards. Asking again adds new rows.
export const aiDrafts = pgTable("ai_drafts", {
  id: uuid("id").primaryKey().defaultRandom(),
  tripId: uuid("trip_id").notNull().references(() => trips.id, { onDelete: "cascade" }),
  pieceCode: text("piece_code").notNull(),
  optionIndex: integer("option_index").notNull(),
  source: draftSource("source").notNull(),
  // Empty for a pasted answer: the app can't know which AI wrote it.
  provider: text("provider"),
  model: text("model"),
  // Exactly what the AI was given.
  inputSnapshot: text("input_snapshot").notNull(),
  inputHash: text("input_hash").notNull(),
  originalText: text("original_text").notNull(),
  // The AI's own list of claims, and this app's warnings. Help for checking, not proof.
  review: jsonb("review").$type<Review>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("ai_drafts_trip_id_idx").on(t.tripId)]);

// The owner's version, kept apart so the AI's stays as it was.
export const aiDraftEdits = pgTable("ai_draft_edits", {
  draftId: uuid("draft_id").primaryKey().references(() => aiDrafts.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

// One row per paid call, written before the call with its worst possible price, then corrected.
export const aiUsage = pgTable("ai_usage", {
  id: uuid("id").primaryKey().defaultRandom(),
  idempotencyKey: text("idempotency_key").notNull().unique(),
  // Money already spent still counts after its trip is deleted.
  tripId: uuid("trip_id").references(() => trips.id, { onDelete: "set null" }),
  inputTokens: integer("input_tokens"),
  outputTokens: integer("output_tokens"),
  // Millionths of a dollar.
  costMicros: integer("cost_micros").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// App-wide switches, one row each. A missing row means the safe default (AI off).
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
