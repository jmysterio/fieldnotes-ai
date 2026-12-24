import { boolean, date, doublePrecision, integer, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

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
  // The first stage only, set when a trip is completed. The board phase keeps calculated and hand-picked stages apart.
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

// App-wide switches, one row each. A missing row means the safe default (AI off).
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
