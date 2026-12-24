import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setFavorite } from "@/app/actions";
import DestinationPage from "@/app/destinations/[id]/page";
import Home from "@/app/page";
import TimelinePage from "@/app/trips/[id]/timeline/page";
import { createSession, SESSION_COOKIE } from "@/lib/auth/session";
import { db, sql } from "@/lib/db";
import { destinations, photoCameraMeta, photoCorrections, photos, sessions, sourceReferences, trips, tripStops } from "@/lib/db/schema";

let token: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (name === SESSION_COOKIE && token ? { value: token } : undefined) }),
}));

const props = (id: string) => ({ params: Promise.resolve({ id }), searchParams: Promise.resolve({}) });
const timeline = async (id: string) => renderToStaticMarkup(await TimelinePage(props(id)));
const newTrip = async (values: Partial<typeof trips.$inferInsert> = {}) => (await db.insert(trips).values({ title: "Loop", ...values }).returning())[0].id;
const newPlace = async (values: Partial<typeof destinations.$inferInsert> = {}) => (await db.insert(destinations).values({ name: "Falls", ...values }).returning())[0].id;
const newStop = async (tripId: string, destinationId: string, position = 1) => (await db.insert(tripStops).values({ tripId, destinationId, position }).returning())[0].id;
/** Only the record: these tests are about what the pages say, not the files. */
async function newPhoto(tripId: string, name: string, { stopId = null as string | null, capturedAt = null as string | null, fix = 0 } = {}) {
  const [p] = await db
    .insert(photos)
    .values({ tripId, stopId, originalFilename: name, sha256: crypto.randomUUID(), mime: "image/jpeg", originalBytes: 1, storedBytes: 1, width: 1, height: 1 })
    .returning();
  await db.insert(photoCameraMeta).values({ photoId: p.id, capturedAt });
  if (fix) await db.insert(photoCorrections).values({ photoId: p.id, timeOffsetMinutes: fix });
  return p.id;
}
/** The words, in the order they show up in the page. */
const inOrder = (html: string, ...words: string[]) => {
  const at = words.map((w) => html.indexOf(w));
  expect(at, words.join(" | ")).not.toContain(-1);
  expect(at).toEqual([...at].sort((a, b) => a - b));
};

beforeEach(async () => {
  for (const t of [trips, destinations, sessions]) await db.delete(t);
  token = await createSession();
});
afterEach(() => vi.unstubAllEnvs());
afterAll(() => sql.end());

describe("trip timeline", () => {
  it("signed out: goes to the login page", async () => {
    const id = await newTrip();
    token = undefined;
    await expect(TimelinePage(props(id))).rejects.toMatchObject({ digest: expect.stringContaining("/login") });
  });

  it("shows the story, then the stops in order with their own details and photos", async () => {
    const tripId = await newTrip({ rideReport: "It rained.", notes: "Bring gloves." });
    const [a, b] = [await newPlace({ name: "Aqueduct", town: "Peninsula", notes: "Park south", research: "Built 1827" }), await newPlace({ name: "Bridge" })];
    await db.insert(sourceReferences).values({ destinationId: a, url: "https://example.org/hours", note: "Open late", checkedOn: "2026-11-01" });
    const second = await newStop(tripId, a, 2);
    const first = await newStop(tripId, b, 1);
    await newPhoto(tripId, "at-aqueduct.jpg", { stopId: second });
    await newPhoto(tripId, "at-bridge.jpg", { stopId: first });
    inOrder(await timeline(tripId), "It rained.", "Bring gloves.", "Bridge</a>", "at-bridge.jpg", "Aqueduct</a>", "Peninsula", "Park south", "Built 1827", "https://example.org/hours", "Open late", "at-aqueduct.jpg");
  });

  it("orders photos by fixed time, and puts ones with no time last without making one up", async () => {
    const tripId = await newTrip({ tripDate: "2026-11-28" });
    const stopId = await newStop(tripId, await newPlace());
    await newPhoto(tripId, "no-time.jpg", { stopId });
    await newPhoto(tripId, "slow-clock.jpg", { stopId, capturedAt: "2026-11-28 09:00:00", fix: 60 });
    await newPhoto(tripId, "good-clock.jpg", { stopId, capturedAt: "2026-11-28 09:30:00" });
    inOrder(await timeline(tripId), "good-clock.jpg", "2026-11-28 09:30", "slow-clock.jpg", "2026-11-28 10:00", "no-time.jpg", "Time unknown");
  });

  it("keeps photos with no stop under Between stops, after the stops", async () => {
    const tripId = await newTrip();
    expect(await timeline(tripId)).not.toContain("Between stops");
    await newStop(tripId, await newPlace());
    await newPhoto(tripId, "roadside.jpg");
    inOrder(await timeline(tripId), "Falls</a>", "Between stops", "roadside.jpg");
  });

  it("still tells the story when the photo folder is unplugged", async () => {
    const tripId = await newTrip({ rideReport: "It rained." });
    await newPhoto(tripId, "roadside.jpg", { stopId: await newStop(tripId, await newPlace()) });
    vi.stubEnv("PHOTO_DATA_DIR", "");
    const html = await timeline(tripId);
    inOrder(html, "It rained.", "Falls</a>", "Photo unavailable");
    expect(html).not.toContain("<img");
  });
});

describe("favorites", () => {
  const press = async (tripId: string, photoId: string, on: boolean) => {
    const f = new FormData();
    f.set("tripId", tripId);
    f.set("photoId", photoId);
    if (on) f.set("favorite", "on");
    await expect(setFavorite(f)).rejects.toMatchObject({ digest: expect.stringContaining(`/trips/${tripId}/timeline?saved=photo`) });
  };
  const favorites = async () => (await db.select().from(photos)).filter((p) => p.favorite).map((p) => p.id);

  it("sets and clears one, and only through its own trip", async () => {
    const [tripId, other] = [await newTrip(), await newTrip()];
    const photo = await newPhoto(tripId, "a.jpg");
    await newPhoto(tripId, "b.jpg");
    await press(tripId, photo, true);
    await press(tripId, photo, true); // a double tap changes nothing
    expect(await favorites()).toEqual([photo]);
    await press(other, photo, false);
    expect(await favorites()).toEqual([photo]);
    await press(tripId, photo, false);
    expect(await favorites()).toEqual([]);
  });

  it("makes a trip's favorite its cover picture", async () => {
    const tripId = await newTrip();
    const [first, best] = [await newPhoto(tripId, "a.jpg"), await newPhoto(tripId, "b.jpg")];
    const home = async () => renderToStaticMarkup(await Home({ params: Promise.resolve({}), searchParams: Promise.resolve({}) }));
    expect(await home()).toContain(`/api/photos/${first}/thumb`);
    await press(tripId, best, true);
    const after = await home();
    expect(after).toContain(`/api/photos/${best}/thumb`);
    expect(after).not.toContain(first);
  });
});

describe("a place's visits", () => {
  it("keeps each visit's photos apart, even twice on one trip", async () => {
    const place = await newPlace();
    const [spring, fall] = [await newTrip({ title: "Spring", tripDate: "2026-04-01" }), await newTrip({ title: "Fall", tripDate: "2026-10-01" })];
    const [out, back, only] = [await newStop(fall, place, 1), await newStop(fall, place, 2), await newStop(spring, place, 1)];
    await newPhoto(fall, "out.jpg", { stopId: out });
    await newPhoto(fall, "back.jpg", { stopId: back });
    await newPhoto(fall, "roadside.jpg");
    for (let n = 1; n <= 7; n++) await newPhoto(spring, `spring-${n}.jpg`, { stopId: only });
    const html = renderToStaticMarkup(await DestinationPage(props(place)));
    inOrder(html, "out.jpg", `/trips/${fall}/timeline#stop-${out}`, "back.jpg", `/trips/${fall}/timeline#stop-${back}`, "spring-1.jpg", "spring-6.jpg", "All 7 photos");
    expect(html).toContain(`/trips/${spring}/timeline#stop-${only}`);
    expect(html).not.toContain("roadside.jpg");
    expect(html).not.toContain("spring-7.jpg");
  });
});
