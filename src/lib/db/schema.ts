import { pgTable, text, timestamp } from "drizzle-orm/pg-core";

// The cookie holds a random token; only its SHA-256 is stored, so a DB leak can't be replayed as a login.
export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});
