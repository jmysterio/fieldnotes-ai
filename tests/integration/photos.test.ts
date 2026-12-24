import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import sharp from "sharp";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as actions from "@/app/actions";
import { GET as serve } from "@/app/api/photos/[id]/[size]/route";
import { POST as upload } from "@/app/api/trips/[id]/photos/route";
import { createSession, SESSION_COOKIE } from "@/lib/auth/session";
import { db, sql } from "@/lib/db";
import { destinations, photoCameraMeta, photoCorrections, photos, sessions, trips, tripStops } from "@/lib/db/schema";
import { tripPhotos } from "@/lib/photos";
import { photoFile, uploadDir } from "@/lib/photos/files";
import { fakePhoto } from "../fake-photo";

let token: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (name === SESSION_COOKIE && token ? { value: token } : undefined) }),
}));

const ROOT = process.env.PHOTO_DATA_DIR!;
const DATABASE = new URL(process.env.DATABASE_URL!).pathname.slice(1);
const FOLDER = join(ROOT, DATABASE); // each database keeps its photos in its own subfolder
const form = (fields: Record<string, string>, ticked: string[] = []) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  for (const p of ticked) f.append("photo", p);
  return f;
};
async function redirectOf(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (e) {
    const digest = (e as { digest?: string }).digest;
    if (digest?.startsWith("NEXT_REDIRECT;")) return digest.split(";").slice(2, -2).join(";");
    throw e;
  }
  throw new Error("action did not redirect");
}
const cookie = (): Record<string, string> => (token ? { cookie: `${SESSION_COOKIE}=${token}` } : {});
async function send(tripId: string, body: Buffer | null, headers: Record<string, string> = {}) {
  const req = new NextRequest(`http://localhost:3000/api/trips/${tripId}/photos`, {
    method: "POST",
    body: body && new Uint8Array(body),
    headers: { host: "localhost:3000", "x-filename": "ride.jpg", ...cookie(), ...headers },
  });
  const res = await upload(req, { params: Promise.resolve({ id: tripId }) });
  return { status: res.status, body: (await res.json()) as { id?: string; error?: string } };
}
const view = (id: string, size: string) =>
  serve(new NextRequest(`http://localhost:3000/api/photos/${id}/${size}`, { headers: cookie() }), { params: Promise.resolve({ id, size }) });
const add = async (tripId: string, options?: Parameters<typeof fakePhoto>[0]) => (await send(tripId, await fakePhoto(options))).body.id!;
const newTrip = async (title = "Loop") => (await db.insert(trips).values({ title }).returning())[0].id;
async function newStop(tripId: string) {
  const [d] = await db.insert(destinations).values({ name: "Falls" }).returning();
  return (await db.insert(tripStops).values({ tripId, destinationId: d.id, position: 1 }).returning())[0].id;
}
const uploadsLeft = async () => (existsSync(uploadDir()) ? readdir(uploadDir()) : []);

let tripId: string;
let uploadsBefore: string[];
beforeEach(async () => {
  await db.delete(trips);
  await db.delete(destinations);
  await db.delete(sessions);
  await rm(FOLDER, { recursive: true, force: true });
  await mkdir(FOLDER);
  token = await createSession();
  tripId = await newTrip();
  uploadsBefore = await uploadsLeft();
});
afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  expect(await uploadsLeft()).toEqual(uploadsBefore); // no test may leave an upload behind, passing or failing
});
afterAll(async () => {
  await rm(ROOT, { recursive: true, force: true });
  await sql.end();
});

describe("signed out", () => {
  it("can't upload or see a photo", async () => {
    const id = await add(tripId);
    token = undefined;
    expect((await send(tripId, await fakePhoto())).status).toBe(401);
    for (const size of ["thumb", "display"]) expect((await view(id, size)).status).toBe(401);
    expect(await db.$count(photos)).toBe(1);
  });
});

describe("uploading", () => {
  it("keeps two small copies with no metadata, and only the time and camera", async () => {
    const original = await fakePhoto();
    expect((await sharp(original).metadata()).exif).toBeDefined(); // the test photo really has some
    const { status, body } = await send(tripId, original);
    expect(status).toBe(201);
    expect((await readdir(FOLDER)).sort()).toEqual([photoFile(body.id!, "display"), photoFile(body.id!, "thumb")]);

    for (const [size, edge] of [["display", 2000], ["thumb", 400]] as const) {
      const res = await view(body.id!, size);
      expect(res.headers.get("content-type")).toBe("image/jpeg");
      expect(res.headers.get("x-content-type-options")).toBe("nosniff");
      const bytes = Buffer.from(await res.arrayBuffer());
      const meta = await sharp(bytes).metadata();
      expect([meta.width, meta.height, meta.exif, meta.xmp, meta.iptc]).toEqual([edge, edge / 2, undefined, undefined, undefined]);
      for (const word of ["Exif", "GPS", "Fakecam", "Somebody Private"]) expect(bytes.includes(word)).toBe(false);
    }
    expect(await db.select().from(photoCameraMeta)).toEqual([{ photoId: body.id, capturedAt: "2026-11-28 10:15:00", make: "Fakecam", model: "FC-1" }]);
    const [row] = await db.select().from(photos);
    expect(row).toMatchObject({ tripId, stopId: null, originalFilename: "ride.jpg", mime: "image/jpeg", originalBytes: original.length, width: 2000, height: 1000 });
    expect(JSON.stringify([row, await db.select().from(photoCameraMeta)])).not.toMatch(/gps|latitude|Somebody/i);
  });

  it("turns a sideways photo upright and doesn't blow up a small one", async () => {
    const sideways = await sharp(await fakePhoto({ width: 300, height: 100 })).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const { body } = await send(tripId, sideways);
    const meta = await sharp(Buffer.from(await (await view(body.id!, "display")).arrayBuffer())).metadata();
    expect([meta.width, meta.height]).toEqual([100, 300]);
  });

  it("takes a PNG, with no camera facts", async () => {
    const png = await sharp({ create: { width: 50, height: 50, channels: 4, background: { r: 1, g: 2, b: Math.floor(Math.random() * 255), alpha: 0.5 } } }).png().toBuffer();
    expect((await send(tripId, png)).status).toBe(201);
    expect(await db.select().from(photoCameraMeta)).toMatchObject([{ capturedAt: null, make: null, model: null }]);
  });

  it("goes by the file's bytes, not its name", async () => {
    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>');
    const gif = await sharp({ create: { width: 9, height: 9, channels: 3, background: "red" } }).gif().toBuffer();
    for (const bad of [svg, gif, Buffer.from("hello"), Buffer.from([0xff])]) {
      expect(await send(tripId, bad, { "content-type": "image/jpeg" })).toEqual({ status: 415, body: { error: "type" } });
    }
    expect((await send(tripId, null)).status).toBe(415);
    const cutOff = (await fakePhoto()).subarray(0, 600);
    expect(await send(tripId, cutOff)).toEqual({ status: 422, body: { error: "unreadable" } });
    expect(await readdir(FOLDER)).toEqual([]);
  });

  it("refuses a file over 25 MB and a picture over 100 megapixels", async () => {
    const jpegStart = Buffer.from([0xff, 0xd8, 0xff]);
    expect(await send(tripId, Buffer.concat([jpegStart, Buffer.alloc(25 * 1024 * 1024 - 2)]))).toEqual({ status: 413, body: { error: "tooBig" } });
    const atLimit = await send(tripId, Buffer.concat([jpegStart, Buffer.alloc(25 * 1024 * 1024 - 3)]));
    expect(atLimit.status).toBe(422); // exactly 25 MB gets past the size check, then turns out to be junk
    const huge = await sharp({ create: { width: 10_001, height: 10_000, channels: 3, background: "red" } }).png().toBuffer();
    expect(await send(tripId, huge)).toEqual({ status: 413, body: { error: "tooBig" } });
    expect(await db.$count(photos)).toBe(0);
  });

  it("says when a photo is already saved, even when it's sent twice at once", async () => {
    const photo = await fakePhoto();
    const both = await Promise.all([send(tripId, photo), send(tripId, photo)]);
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await send(await newTrip("Other"), photo)).toEqual({ status: 409, body: { error: "duplicate" } });
    expect(await db.$count(photos)).toBe(1);
    expect(await readdir(FOLDER)).toHaveLength(2);
  });

  it("refuses other sites, junk ids and trips that don't exist", async () => {
    const photo = await fakePhoto();
    expect((await send(tripId, photo, { origin: "https://evil.example" })).status).toBe(403);
    expect((await send("junk", photo)).status).toBe(404);
    expect((await send(crypto.randomUUID(), photo)).status).toBe(404);
    expect(await db.$count(photos)).toBe(0);
  });

  it("cleans the file name, and drops one that says where home is", async () => {
    await send(tripId, await fakePhoto(), { "x-filename": encodeURIComponent("..\\..\\C:/secret/day\n1.jpg") });
    await send(tripId, await fakePhoto(), { "x-filename": "Zzhometown_01.jpg" });
    await send(tripId, await fakePhoto(), { "x-filename": "%E0%A4%A" });
    expect((await db.select().from(photos)).map((p) => p.originalFilename).sort()).toEqual(["day1.jpg", "photo", "photo"]);
  });

  it("stops at the storage limit", async () => {
    vi.stubEnv("PHOTO_LIMIT_GB", "0.000001");
    expect(await send(tripId, await fakePhoto())).toEqual({ status: 507, body: { error: "full" } });
    expect(await readdir(FOLDER)).toEqual([]);
  });

  it("leaves no files when the database refuses the photo", async () => {
    vi.spyOn(db, "transaction").mockRejectedValueOnce(new Error("database is down"));
    await expect(send(tripId, await fakePhoto())).rejects.toThrow("database is down");
    expect(await readdir(FOLDER)).toEqual([]);
    expect(await db.$count(photos)).toBe(0);
  });
});

describe("photo folder not there", () => {
  it.each([
    ["not set", ""],
    ["unplugged", join(tmpdir(), "fieldbook-no-such-folder")],
    ["inside the app", join(process.cwd(), "src")],
    ["not a full path", "photos"],
  ])("%s: nothing uploads, nothing is created, nothing is deleted", async (_, dir) => {
    const id = await add(tripId);
    vi.stubEnv("PHOTO_DATA_DIR", dir);
    expect(await send(tripId, await fakePhoto())).toEqual({ status: 503, body: { error: "storage" } });
    expect((await view(id, "thumb")).status).toBe(503);
    expect(await redirectOf(actions.deletePhotos(form({ tripId, confirm: "on" }, [id])))).toBe(`/trips/${tripId}?error=storage`);
    expect(await redirectOf(actions.deleteTrip(form({ tripId, confirm: "on" })))).toBe(`/trips/${tripId}?error=storage`);
    expect(existsSync(join(tmpdir(), "fieldbook-no-such-folder"))).toBe(false);
    expect(await db.$count(photos)).toBe(1);
    expect((await tripPhotos(tripId)).map((p) => p.id)).toEqual([id]); // the journal still lists it
    expect(await readdir(FOLDER)).toHaveLength(2);
  });
});

describe("viewing", () => {
  it("finds photos by id only", async () => {
    const id = await add(tripId);
    for (const [i, size] of [["../../secret", "thumb"], [crypto.randomUUID(), "thumb"], [id, "original"], [id, "../x"]]) {
      expect((await view(i, size)).status).toBe(404);
    }
    await rm(join(FOLDER, photoFile(id, "thumb")));
    expect((await view(id, "thumb")).status).toBe(503);
  });
});

describe("labels, clock fix and delete", () => {
  it("labels ticked photos with a stop, and a removed stop turns them back to Between stops", async () => {
    const stopId = await newStop(tripId);
    const [a, b, c] = [await add(tripId), await add(tripId), await add(tripId)];
    expect(await redirectOf(actions.labelPhotos(form({ tripId, stopId }, [a, b])))).toBe(`/trips/${tripId}?saved=photosLabeled#photos`);
    const labels = async () => Object.fromEntries((await db.select().from(photos)).map((p) => [p.id, p.stopId]));
    expect(await labels()).toEqual({ [a]: stopId, [b]: stopId, [c]: null });
    await redirectOf(actions.labelPhotos(form({ tripId, stopId: "" }, [b])));
    expect((await labels())[b]).toBeNull();
    await redirectOf(actions.removeStop(form({ tripId, stopId })));
    expect(await labels()).toEqual({ [a]: null, [b]: null, [c]: null });
  });

  it("the clock fix changes the order but never the camera's own time", async () => {
    const early = await add(tripId, { taken: "2026:11:28 09:00:00" });
    const late = await add(tripId, { taken: "2026:11:28 09:30:00" });
    const unknown = await add(tripId, { taken: "0000:00:00 00:00:00" });
    const order = async () => (await tripPhotos(tripId)).map((p) => [p.id, p.takenAt]);
    expect(await order()).toEqual([[early, "2026-11-28 09:00"], [late, "2026-11-28 09:30"], [unknown, null]]);
    for (let tap = 0; tap < 2; tap++) await redirectOf(actions.setPhotoClock(form({ tripId, minutes: "60" }, [early, unknown])));
    expect(await order()).toEqual([[late, "2026-11-28 09:30"], [early, "2026-11-28 10:00"], [unknown, null]]);
    const [camera] = await db.select().from(photoCameraMeta).where(eq(photoCameraMeta.photoId, early));
    expect(camera.capturedAt).toBe("2026-11-28 09:00:00");
    for (const minutes of ["", "1.5", "abc", "99999999"]) {
      expect(await redirectOf(actions.setPhotoClock(form({ tripId, minutes }, [early])))).toBe(`/trips/${tripId}?error=minutes`);
    }
  });

  it("refuses photos and stops from another trip, junk, and nothing ticked", async () => {
    const other = await newTrip("Other");
    const [mine, theirs, theirStop] = [await add(tripId), await add(other), await newStop(other)];
    const bad = `/trips/${tripId}?error=photo`;
    for (const ticked of [[mine, theirs], ["junk"], []]) {
      expect(await redirectOf(actions.labelPhotos(form({ tripId, stopId: "" }, ticked)))).toBe(bad);
      expect(await redirectOf(actions.setPhotoClock(form({ tripId, minutes: "5" }, ticked)))).toBe(bad);
      expect(await redirectOf(actions.deletePhotos(form({ tripId, confirm: "on" }, ticked)))).toBe(bad);
    }
    expect(await redirectOf(actions.labelPhotos(form({ tripId, stopId: theirStop }, [mine])))).toBe(`/trips/${tripId}?error=stopId`);
    expect(await db.$count(photos)).toBe(2);
    expect(await db.$count(photoCorrections)).toBe(0);
  });

  it("deletes the ticked photos' copies only, after a confirm, and nothing else in the folder", async () => {
    const [gone, kept] = [await add(tripId), await add(tripId)];
    await writeFile(join(FOLDER, "my original.jpg"), "mine");
    expect(await redirectOf(actions.deletePhotos(form({ tripId }, [gone])))).toBe(`/trips/${tripId}?error=confirm`);
    expect(await redirectOf(actions.deletePhotos(form({ tripId, confirm: "on" }, [gone])))).toBe(`/trips/${tripId}?saved=photosDeleted#photos`);
    expect((await readdir(FOLDER)).sort()).toEqual([photoFile(kept, "display"), photoFile(kept, "thumb"), "my original.jpg"].sort());
    expect(await db.$count(photoCameraMeta)).toBe(1);
  });

  it("deleting a trip deletes its photo copies and leaves other trips' alone", async () => {
    await add(tripId);
    const kept = await add(await newTrip("Other"));
    await redirectOf(actions.deleteTrip(form({ tripId, confirm: "on" })));
    expect((await readdir(FOLDER)).sort()).toEqual([photoFile(kept, "display"), photoFile(kept, "thumb")]);
  });
});

describe("photos:check after a crash", () => {
  const check = (dir: string, ...args: string[]) => {
    try {
      return { ok: true, out: execFileSync(process.execPath, ["scripts/check-photos.mts", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], env: { ...process.env, PHOTO_DATA_DIR: dir, TEMP: dir, TMP: dir, TMPDIR: dir } }) };
    } catch (e) {
      return { ok: false, out: (e as { stdout: string }).stdout };
    }
  };

  it("reports first, then deletes only its own old leftovers", async () => {
    const id = await add(tripId);
    const root = await mkdtemp(join(tmpdir(), "fieldbook-check-"));
    const dir = join(root, DATABASE);
    try {
      await mkdir(dir);
      // the live app sharing the same PHOTO_DATA_DIR: its photos aren't in this database, and must never count as leftovers
      const live = join(root, "some_other_database", photoFile(crypto.randomUUID(), "display"));
      const above = join(root, photoFile(crypto.randomUUID(), "display"));
      await mkdir(join(root, "some_other_database"));
      for (const f of [live, above]) {
        await writeFile(f, "x");
        await utimes(f, new Date(0), new Date(0));
      }
      const old = (n: string) => utimes(join(dir, n), new Date(0), new Date(0));
      const lost = photoFile(crypto.randomUUID(), "display");
      const half = `${photoFile(id, "thumb")}.${crypto.randomUUID()}.tmp`;
      const fresh = photoFile(crypto.randomUUID(), "display");
      const mine = [photoFile(id, "display"), photoFile(id, "thumb"), "my original.jpg"];
      await mkdir(join(root, "fieldbook-uploads"));
      const stuck = join("..", "fieldbook-uploads", "a.upload");
      for (const n of [lost, half, fresh, stuck, ...mine]) await writeFile(join(dir, n), "x");
      for (const n of [lost, half, stuck, ...mine]) await old(n);

      expect(check(root)).toMatchObject({ ok: true, out: expect.stringContaining("1 photos. 0 with a missing file. 3 leftover files.") });
      expect(existsSync(join(dir, lost))).toBe(true);
      check(root, "--fix");
      for (const f of [live, above]) expect(existsSync(f)).toBe(true);
      for (const n of [lost, half, stuck]) expect(existsSync(join(dir, n))).toBe(false);
      for (const n of [fresh, ...mine]) expect(existsSync(join(dir, n))).toBe(true);

      await rm(join(dir, photoFile(id, "thumb")));
      const after = check(root);
      expect(after.ok).toBe(false);
      expect(after.out).toContain(`Missing a file: photo ${id}`);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
