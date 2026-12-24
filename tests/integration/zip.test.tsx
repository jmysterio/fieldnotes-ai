import { rm, unlink } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { strFromU8, unzipSync } from "fflate";
import { NextRequest } from "next/server";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { removeStop } from "@/app/actions";
import { GET as exportData } from "@/app/api/export/route";
import { POST as upload } from "@/app/api/trips/[id]/photos/route";
import { POST as zip } from "@/app/api/trips/[id]/zip/route";
import DownloadPage from "@/app/trips/[id]/download/page";
import { createSession, SESSION_COOKIE } from "@/lib/auth/session";
import { db, sql } from "@/lib/db";
import { destinations, photoCorrections, photos, sessions, trips, tripStops } from "@/lib/db/schema";
import { photoDir, photoFile } from "@/lib/photos/files";
import { sharedPhotos } from "@/lib/photos/share";
import { exportSchema } from "../export-schema";
import { fakePhoto } from "../fake-photo";

let token: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (name === SESSION_COOKIE && token ? { value: token } : undefined) }),
}));
const cookie = (): Record<string, string> => (token ? { cookie: `${SESSION_COOKIE}=${token}` } : {});

async function add(tripId: string, stopId: string | null, name = "DSC_1.jpg") {
  const req = new NextRequest(`http://localhost:3000/api/trips/${tripId}/photos`, { method: "POST", body: new Uint8Array(await fakePhoto()), headers: { "x-filename": name, ...cookie() } });
  const { id } = await (await upload(req, { params: Promise.resolve({ id: tripId }) })).json();
  await db.update(photos).set({ stopId }).where(eq(photos.id, id));
  return id as string;
}
async function download(id: string, ticked: string[], headers: Record<string, string> = {}) {
  const form = new URLSearchParams(ticked.map((p) => ["photo", p]));
  return zip(new NextRequest(`http://localhost:3000/api/trips/${id}/zip`, { method: "POST", body: form, headers: { host: "localhost:3000", ...cookie(), ...headers } }), { params: Promise.resolve({ id }) });
}
const exportWithPhotos = () => exportData(new NextRequest("http://localhost:3000/api/export?photos=1", { headers: cookie() }));
const files = async (res: Response) => unzipSync(new Uint8Array(await res.arrayBuffer()));

let trip: string;
let shown: string;
let between: string;
let hidden: string;
beforeEach(async () => {
  for (const t of [photos, tripStops, trips, destinations, sessions]) await db.delete(t);
  await rm(await photoDir(), { recursive: true, force: true });
  token = await createSession();
  trip = (await db.insert(trips).values({ title: "Loop", routeUrl: "https://maps.example/route" }).returning())[0].id;
  const [garage, falls] = await db.insert(destinations).values([{ name: "Garageword", isPrivate: true }, { name: "Blue Hen Falls!" }]).returning();
  const [s1, s2] = await db.insert(tripStops).values([{ tripId: trip, destinationId: garage.id, position: 1 }, { tripId: trip, destinationId: falls.id, position: 2 }]).returning();
  hidden = await add(trip, s1.id);
  shown = await add(trip, s2.id, "Garageword.jpg");
  between = await add(trip, null);
});
afterAll(() => sql.end());

describe("photos for a post", () => {
  it("zips the ticked photos, named by stop, with no camera or location data and nothing from a private place", async () => {
    const res = await download(trip, [shown, between, hidden]);
    expect(res.headers.get("content-disposition")).toMatch(/^attachment; filename="fieldbook-photos-\d{4}-\d{2}-\d{2}\.zip"$/);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const inside = await files(res);
    expect(Object.keys(inside)).toEqual(["stop-1-blue-hen-falls-1.jpg", "between-stops-1.jpg"]);
    for (const file of Object.values(inside)) {
      const meta = await sharp(file).metadata();
      expect(meta.format).toBe("jpeg");
      expect([meta.exif, meta.xmp, meta.iptc]).toEqual([undefined, undefined, undefined]);
    }
    expect(Object.keys(await files(await download(trip, [between])))).toEqual(["between-stops-1.jpg"]);
  });

  it("shows the list first, without the private one", async () => {
    const html = renderToStaticMarkup(await DownloadPage({ params: Promise.resolve({ id: trip }), searchParams: Promise.resolve({}) }));
    expect(html).toContain("stop-1-blue-hen-falls-1.jpg");
    expect(html).toContain("1 photo at a private place left out");
    expect(html).not.toContain(hidden);
  });

  it("makes nothing for a stranger, another site, nothing ticked, another trip's photo, or a private one", async () => {
    expect((await download(trip, [shown], { origin: "https://evil.example" })).status).toBe(403);
    const [other] = await db.insert(trips).values({ title: "Other" }).returning();
    for (const [id, ticked] of [[trip, []], [trip, [hidden]], [other.id, [shown]]] as const) {
      expect((await download(id, [...ticked])).headers.get("location")).toBe(`/trips/${id}/download?error=noPhotos`);
    }
    expect((await download("junk", [shown])).status).toBe(404);
    token = undefined;
    expect((await download(trip, [shown])).status).toBe(401);
    await expect(DownloadPage({ params: Promise.resolve({ id: trip }), searchParams: Promise.resolve({}) })).rejects.toMatchObject({ digest: expect.stringContaining("/login") });
  });

  it("stops at a name on the home list, and at a missing file, before anything is sent", async () => {
    await unlink(join(await photoDir(), photoFile(shown, "display")));
    expect((await download(trip, [shown])).headers.get("location")).toContain("error=photoFiles");
    expect((await exportWithPhotos()).headers.get("location")).toBe("/?error=photoFiles");
    await db.update(destinations).set({ name: "Zzhometown Falls" }).where(eq(destinations.isPrivate, false));
    expect((await download(trip, [shown])).headers.get("location")).toContain("error=exportBlocked");
  });
});

it("won't remove a private stop that still has photos, because they'd stop being private", async () => {
  const stops = await db.select().from(tripStops).orderBy(tripStops.position);
  const remove = async (stopId: string) => {
    const form = new FormData();
    form.set("tripId", trip);
    form.set("stopId", stopId);
    return removeStop(form).then(() => "", (e: { digest: string }) => e.digest);
  };
  expect(await remove(stops[0].id)).toContain("error=privatePhotos");
  expect((await sharedPhotos(trip)).leftOut).toBe(1);
  expect(await remove(stops[1].id)).toContain("saved=stopRemoved");
  await db.delete(photos).where(eq(photos.id, hidden));
  expect(await remove(stops[0].id)).toContain("saved=stopRemoved");
});

describe("the full download with photos", () => {
  it("holds the data file and every photo it lists, and nothing private", async () => {
    await db.insert(photoCorrections).values({ photoId: shown, timeOffsetMinutes: 60 });
    const res = await exportWithPhotos();
    expect(res.headers.get("content-disposition")).toMatch(/fieldbook-export-\d{4}-\d{2}-\d{2}\.zip"$/);
    const inside = await files(res);
    const json = strFromU8(inside["fieldbook-export.json"]);
    const data = exportSchema.parse(JSON.parse(json));
    expect(data.privatePhotosLeftOut).toBe(1);
    expect(data.trips[0].photos).toHaveLength(2);
    expect(data.trips[0].photos.find((p) => p.file.includes(shown))).toEqual({
      file: `photos/${shown}.jpg`, cameraName: null, stop: 2, favorite: false, // its own name gave a private place away
      cameraTime: "2026-11-28 10:15:00", clockFixMinutes: 60, cameraMake: "Fakecam", cameraModel: "FC-1",
    });
    expect(data.trips[0].photos.find((p) => p.file.includes(between))).toMatchObject({ stop: null, cameraName: "DSC_1.jpg" });
    expect(Object.keys(inside).sort()).toEqual(["fieldbook-export.json", `photos/${shown}.jpg`, `photos/${between}.jpg`].sort());
    for (const secret of ["Garageword", hidden, "maps.example", "GPS", "Somebody Private", "scrypt"]) expect(json).not.toContain(secret);
  });
});
