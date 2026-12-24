// Where photo copies live and what they're called. No "@/" imports here: scripts/check-photos.mts loads it too.
import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { access, mkdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { isAbsolute, join, relative, resolve } from "node:path";

export const SIZES = ["thumb", "display"] as const;
export type Size = (typeof SIZES)[number];

/** Uploads wait here while they're processed, never in the photo folder. */
export const uploadDir = () => join(tmpdir(), "fieldbook-uploads");

/** Names come from the photo's id only, so nothing a browser sends ever becomes a path. */
export const photoFile = (id: string, size: Size) => `${id}-${size}.jpg`;
const OURS = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-(?:thumb|display)\.jpg(?:\.[0-9a-f-]+\.tmp)?$/;
/** The photo id in one of our file names, or null for a file that isn't ours (so nothing ever deletes it). */
export const idInName = (name: string) => OURS.exec(name)?.[1] ?? null;

/** The photo folder is missing, unplugged, read-only, or set to somewhere photos must not go. */
export class StorageUnavailable extends Error {
  constructor() {
    super("photo storage unavailable");
    this.name = "StorageUnavailable";
  }
}

/**
 * This database's own folder inside PHOTO_DATA_DIR, so the live app and the dev copy can share one setting
 * and photos:check can never take the other one's photos for leftovers.
 * Never creates PHOTO_DATA_DIR itself: on an unplugged drive that would quietly save somewhere else.
 */
export async function photoDir(): Promise<string> {
  const dir = process.env.PHOTO_DATA_DIR?.trim();
  if (!dir || !isAbsolute(dir)) throw new StorageUnavailable();
  const fromApp = relative(resolve(/* turbopackIgnore: true */ process.cwd()), resolve(dir));
  if (!fromApp.startsWith("..") && !isAbsolute(fromApp)) throw new StorageUnavailable(); // inside the app's own folder
  try {
    if (!(await stat(dir)).isDirectory()) throw new StorageUnavailable();
    await access(dir, constants.W_OK);
    const own = join(dir, decodeURIComponent(new URL(process.env.DATABASE_URL!).pathname.slice(1)));
    await mkdir(own, { recursive: true });
    return own;
  } catch {
    throw new StorageUnavailable();
  }
}

/** Writes both copies. Each appears under its real name only once it's complete; a failure leaves neither. */
export async function saveCopies(dir: string, id: string, copies: Record<Size, Buffer>): Promise<void> {
  const tmp = (size: Size) => join(dir, `${photoFile(id, size)}.${randomUUID()}.tmp`);
  const paths = SIZES.map((size) => ({ size, tmp: tmp(size), final: join(dir, photoFile(id, size)) }));
  try {
    for (const p of paths) await writeFile(p.tmp, copies[p.size], { flag: "wx" });
    for (const p of paths) await rename(p.tmp, p.final);
  } catch (e) {
    for (const p of paths) for (const f of [p.tmp, p.final]) await rm(f, { force: true }).catch(() => {});
    throw e;
  }
}

/** Deletes the app's own copies of these photos. The owner's originals live elsewhere and are never touched. */
export async function deleteCopies(dir: string, ids: string[]): Promise<void> {
  for (const id of ids) for (const size of SIZES) await rm(join(dir, photoFile(id, size)), { force: true });
}
