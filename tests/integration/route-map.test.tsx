import { prerenderToNodeStream } from "react-dom/static";
import { text } from "node:stream/consumers";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import TripPage from "@/app/trips/[id]/page";
import { createSession, SESSION_COOKIE } from "@/lib/auth/session";
import { db, sql } from "@/lib/db";
import { destinations, sessions, trips, tripStops } from "@/lib/db/schema";
import { routeMap } from "@/lib/route-map";

let token: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (name === SESSION_COOKIE && token ? { value: token } : undefined) }),
}));
vi.mock("next/navigation", async (real) => ({ ...(await real<object>()), useRouter: () => ({}) })); // the upload button wants a browser's router

const env = { GOOGLE_MAPS_EMBED_KEY: "fake-key", MAP_PROXY_START: "Fakeville Visitor Center" };
type Place = { name: string; town?: string; latitude?: number; longitude?: number; isPrivate?: boolean };
async function trip(places: Place[]) {
  const [t] = await db.insert(trips).values({ title: "Loop", routeUrl: "https://maps.example/saved" }).returning();
  for (const [i, p] of places.entries()) {
    const [d] = await db.insert(destinations).values(p).returning();
    await db.insert(tripStops).values({ tripId: t.id, destinationId: d.id, position: i + 1 });
  }
  return t.id;
}
const query = (url: string | null) => Object.fromEntries(new URL(url!).searchParams);
const FALLS = { name: "Falls & Co", town: "Peninsula" };
const BRIDGE = { name: "Bridge", town: "Everett", latitude: 41.2, longitude: -81.58 };
const GARAGE = { name: "Garageword", town: "Hiddenville", latitude: 41.111, longitude: -81.222, isPrivate: true };

beforeEach(async () => {
  for (const t of [trips, destinations, sessions]) await db.delete(t);
  token = await createSession();
});
afterAll(() => sql.end());

it("starts at the public starting point and ends at the last public stop, in order", async () => {
  const { url, stops } = await routeMap(await trip([FALLS, GARAGE, BRIDGE, { name: "Ice|Cream", town: "Akron" }, { name: "Diner", town: "Akron" }, GARAGE]), env);
  expect(url).toMatch(/^https:\/\/www\.google\.com\/maps\/embed\/v1\/directions\?/);
  expect(query(url)).toEqual({ key: "fake-key", origin: "Fakeville Visitor Center", waypoints: "Falls & Co, Peninsula|41.2,-81.58|Ice Cream, Akron", destination: "Diner, Akron", mode: "driving" });
  expect(stops).toEqual(["Falls & Co", "Bridge", "Ice|Cream", "Diner"]);
  for (const secret of ["Garageword", "Hiddenville", "41.111", "81.222"]) expect(url).not.toContain(secret);
});

it.each([
  ["no key", { MAP_PROXY_START: "x" }, "isn't set up"],
  ["no starting point", { GOOGLE_MAPS_EMBED_KEY: "x", MAP_PROXY_START: " " }, "isn't set up"],
  ["a starting point on the home list", { ...env, MAP_PROXY_START: "12 fakehome lane" }, "home list"],
])("shows the list and no map with %s", async (_, settings, why) => {
  const map = await routeMap(await trip([FALLS, BRIDGE]), settings);
  expect(map).toMatchObject({ url: null, why: expect.stringContaining(why), stops: ["Falls & Co", "Bridge"] });
  expect(JSON.stringify(map).toLowerCase()).not.toContain("fakehome");
});

it("makes no map from one public stop, or when a public stop names a private one", async () => {
  expect((await routeMap(await trip([FALLS, GARAGE]), env)).why).toContain("at least two");
  expect((await routeMap(await trip([FALLS, { name: "Diner by Garageword", town: "Akron" }]), env)).why).toContain("private place");
});

it("says so when it skips a stop with no town, or stops past Google's limit", async () => {
  const many = Array.from({ length: 23 }, (_, i) => ({ name: `Stop${i + 1}`, town: "Akron" }));
  const map = await routeMap(await trip([{ name: "Somewhere" }, ...many]), env);
  expect(query(map.url).waypoints.split("|")).toHaveLength(20);
  expect(query(map.url).destination).toBe("Stop23, Akron");
  expect(map.notes).toEqual(["1 stop has no town or coordinates, so the map skips it.", "A map can hold 21 stops. This one skips 2 just before the last."]);
});

it("the trip page works without a map, keeps the saved route link, and needs a login", async () => {
  // the photo section loads by itself, which renderToStaticMarkup can't wait for
  const page = async (id: string) => text((await prerenderToNodeStream(await TripPage({ params: Promise.resolve({ id }), searchParams: Promise.resolve({}) }))).prelude);
  const id = await trip([FALLS, GARAGE]);
  const html = await page(id);
  expect(html).toContain("The map isn&#x27;t set up yet.");
  expect(html).toContain("https://maps.example/saved");
  expect(html).not.toContain("google.com/maps/embed");
  expect(html).not.toContain("41.111");
  token = undefined;
  await expect(page(id)).rejects.toMatchObject({ digest: expect.stringContaining("/login") });
});
