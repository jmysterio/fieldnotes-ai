import { randomUUID } from "node:crypto";
import { asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { photoCameraMeta, photoCorrections, photos } from "@/lib/db/schema";
import { assertNoHomeTerms, HomeDataError } from "@/lib/home-guard";
import { deleteCopies, photoDir, saveCopies, StorageUnavailable } from "./files";
import { makeCopies, withUpload } from "./process";

/** What the folder may hold. PHOTO_LIMIT_GB changes it; anything that isn't a positive number means the default. */
export const limitBytes = () => {
  const gb = Number(process.env.PHOTO_LIMIT_GB);
  return (gb > 0 ? gb : 20) * 1024 ** 3;
};

/** Counted from the database, so it works while the photo folder is unplugged. */
export async function usedBytes(): Promise<number> {
  const [row] = await db.select({ used: sql<string>`coalesce(sum(${photos.storedBytes}), 0)` }).from(photos);
  return Number(row.used);
}

export async function storageReady(): Promise<boolean> {
  try {
    await photoDir();
    return true;
  } catch (e) {
    if (e instanceof StorageUnavailable) return false;
    throw e;
  }
}

/** The name is only ever shown, never used as a path. One that says where home is gets dropped. */
function shownName(name: string): string {
  const clean = (name.split(/[\\/]/).pop() ?? "").replace(/\p{C}/gu, "").trim().slice(0, 200) || "photo";
  try {
    assertNoHomeTerms(clean.replace(/\.[a-z]+$/i, ""), "photoName");
    return clean;
  } catch (e) {
    if (e instanceof HomeDataError) return "photo";
    throw e;
  }
}

export type AddResult = { id: string } | "duplicate" | "full";

/** Saves one upload. The database row goes in last, so a photo that's listed always has its files. */
export async function addPhoto(tripId: string, name: string, body: ReadableStream<Uint8Array>): Promise<AddResult> {
  const dir = await photoDir();
  return withUpload(body, async (upload) => {
    if ((await db.$count(photos, eq(photos.sha256, upload.sha256))) > 0) return "duplicate";
    const { copies, width, height, camera } = await makeCopies(upload.path);
    const storedBytes = copies.display.length + copies.thumb.length;
    if ((await usedBytes()) + storedBytes > limitBytes()) return "full";

    const id = randomUUID();
    await saveCopies(dir, id, copies);
    try {
      const added = await db.transaction(async (tx) => {
        const [row] = await tx
          .insert(photos)
          .values({ id, tripId, originalFilename: shownName(name), sha256: upload.sha256, mime: upload.mime, originalBytes: upload.bytes, storedBytes, width, height })
          .onConflictDoNothing({ target: photos.sha256 }) // the same photo, sent twice at once
          .returning({ id: photos.id });
        if (row) await tx.insert(photoCameraMeta).values({ photoId: id, ...camera });
        return !!row;
      });
      if (added) return { id };
    } catch (e) {
      await deleteCopies(dir, [id]);
      throw e;
    }
    await deleteCopies(dir, [id]);
    return "duplicate";
  });
}

/** Camera time plus the owner's clock fix. Null when the camera didn't say. */
const takenAt = sql<string | null>`to_char(${photoCameraMeta.capturedAt} + coalesce(${photoCorrections.timeOffsetMinutes}, 0) * interval '1 minute', 'YYYY-MM-DD HH24:MI')`;

/** Photos in the order they were taken; ones with no time come last, in the order they were added. */
const photosWhere = (which: SQL) =>
  db
    .select({ id: photos.id, stopId: photos.stopId, name: photos.originalFilename, favorite: photos.favorite, takenAt, offset: sql<number>`coalesce(${photoCorrections.timeOffsetMinutes}, 0)` })
    .from(photos)
    .leftJoin(photoCameraMeta, eq(photoCameraMeta.photoId, photos.id))
    .leftJoin(photoCorrections, eq(photoCorrections.photoId, photos.id))
    .where(which)
    .orderBy(
      sql`${photoCameraMeta.capturedAt} + coalesce(${photoCorrections.timeOffsetMinutes}, 0) * interval '1 minute' asc nulls last`,
      asc(photos.createdAt),
      asc(photos.id),
    );

/** Each trip's first favorite, or its first photo, by trip id. Empty while the photo folder can't be reached. */
export async function tripCovers(): Promise<Map<string, string>> {
  if (!(await storageReady())) return new Map();
  const rows = await db
    .selectDistinctOn([photos.tripId], { tripId: photos.tripId, id: photos.id })
    .from(photos)
    .orderBy(photos.tripId, desc(photos.favorite), asc(photos.createdAt), asc(photos.id));
  return new Map(rows.map((r) => [r.tripId, r.id]));
}

export const tripPhotos = (tripId: string) => photosWhere(eq(photos.tripId, tripId));
export const stopPhotos = (stopIds: string[]) => photosWhere(inArray(photos.stopId, stopIds));
