import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { sessions } from "@/lib/db/schema";

export const SESSION_COOKIE = "fb_session";
export const SESSION_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

const idFor = (token: string) => createHash("sha256").update(token).digest("hex");
const newExpiry = () => new Date(Date.now() + SESSION_DAYS * DAY_MS);

export async function createSession(): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db.insert(sessions).values({ id: idFor(token), expiresAt: newExpiry() });
  return token;
}

/** True only for an existing, unexpired session. Slides the 30-day idle expiry on use. */
export async function isOwnerSession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const id = idFor(token);
  const [row] = await db.select().from(sessions).where(eq(sessions.id, id));
  if (!row) return false;
  if (row.expiresAt.getTime() <= Date.now()) {
    await db.delete(sessions).where(eq(sessions.id, id));
    return false;
  }
  await db.update(sessions).set({ expiresAt: newExpiry() }).where(eq(sessions.id, id));
  return true;
}

export async function deleteSession(token: string | undefined): Promise<void> {
  if (token) await db.delete(sessions).where(eq(sessions.id, idFor(token)));
}
