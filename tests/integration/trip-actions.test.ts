import { asc, eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as actions from "@/app/actions";
import { createSession, SESSION_COOKIE } from "@/lib/auth/session";
import { db, sql } from "@/lib/db";
import { destinations, sessions, sourceReferences, trips, tripStops } from "@/lib/db/schema";

// Server actions read the login cookie through next/headers; tests hand it whatever token they want.
let token: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (name === SESSION_COOKIE && token ? { value: token } : undefined) }),
}));

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

/** Server actions finish by redirecting (Next throws a special error). Returns where it sent the browser. */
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

const idFrom = (path: string) => path.split("?")[0].split("/").pop()!;
const signIn = async () => (token = await createSession());

async function newTrip(title = "Cuyahoga loop") {
  return idFrom(await redirectOf(actions.createTrip(form({ title, tripDate: "2026-11-28" }))));
}
async function newDestination(name = "Brandywine Falls") {
  return idFrom(await redirectOf(actions.createDestination(form({ name, town: "Sagamore Hills" }))));
}
const stopsOf = (tripId: string) =>
  db.select().from(tripStops).where(eq(tripStops.tripId, tripId)).orderBy(asc(tripStops.position));

beforeEach(async () => {
  token = undefined;
  await db.delete(tripStops);
  await db.delete(sourceReferences);
  await db.delete(trips);
  await db.delete(destinations);
  await db.delete(sessions);
});
afterAll(async () => {
  await sql.end();
});

describe("signed out", () => {
  it.each(Object.keys(actions))("%s sends you to /login and changes nothing", async (name) => {
    const action = (actions as Record<string, (f: FormData) => Promise<void>>)[name];
    const junk = form({ title: "x", name: "x", tripId: crypto.randomUUID(), destinationId: crypto.randomUUID() });
    expect(await redirectOf(action(junk))).toBe("/login");
    expect(await db.select().from(trips)).toHaveLength(0);
    expect(await db.select().from(destinations)).toHaveLength(0);
  });

  it("a made-up cookie is treated as signed out", async () => {
    token = "not-a-real-session";
    expect(await redirectOf(actions.createTrip(form({ title: "x" })))).toBe("/login");
  });
});

describe("trips", () => {
  beforeEach(signIn);

  it("creates a trip and opens its page", async () => {
    const to = await redirectOf(actions.createTrip(form({ title: "  Cuyahoga loop ", tripDate: "2026-11-28" })));
    expect(to).toMatch(/^\/trips\/[0-9a-f-]{36}\?saved=tripCreated$/);
    const [trip] = await db.select().from(trips);
    expect(trip).toMatchObject({ title: "Cuyahoga loop", tripDate: "2026-11-28" });
  });

  it("rejects a trip with no name or a fake date, and saves nothing", async () => {
    expect(await redirectOf(actions.createTrip(form({ title: "   " })))).toBe("/?error=title");
    expect(await redirectOf(actions.createTrip(form({ title: "Loop", tripDate: "2026-02-30" })))).toBe("/?error=tripDate");
    expect(await db.select().from(trips)).toHaveLength(0);
  });

  it("deletes only with the confirm box ticked, taking its stops with it", async () => {
    const tripId = await newTrip();
    await redirectOf(actions.addStop(form({ tripId, destinationId: await newDestination() })));
    expect(await redirectOf(actions.deleteTrip(form({ tripId })))).toBe(`/trips/${tripId}?error=confirm`);
    expect(await redirectOf(actions.deleteTrip(form({ tripId, confirm: "on" })))).toBe("/?saved=tripDeleted");
    expect(await db.select().from(trips)).toHaveLength(0);
    expect(await db.select().from(tripStops)).toHaveLength(0);
  });

  it("a junk id comes back as an error, not a crash", async () => {
    expect(await redirectOf(actions.updateTrip(form({ tripId: "1 or 1=1", title: "x" })))).toBe("/?error=tripId");
  });

  it("saves a route link, refuses a script link, and clears it when emptied", async () => {
    const tripId = await newTrip();
    const route = "https://maps.app.goo.gl/AbC123";
    const save = (routeUrl: string) => redirectOf(actions.updateTrip(form({ tripId, title: "Loop", routeUrl })));
    const saved = async () => (await db.select().from(trips))[0].routeUrl;

    expect(await save(` ${route} `)).toBe(`/trips/${tripId}?saved=tripSaved`);
    expect(await saved()).toBe(route);
    expect(await save("javascript:alert(1)")).toBe(`/trips/${tripId}?error=routeUrl`);
    expect(await save(`https://maps.google.com/?q=${"x".repeat(2000)}`)).toBe(`/trips/${tripId}?error=routeUrl`);
    expect(await saved()).toBe(route);
    await save("");
    expect(await saved()).toBe("");
  });
});

describe("stops", () => {
  beforeEach(signIn);

  it("adds stops in order, moves one up, and removes one", async () => {
    const tripId = await newTrip();
    const [a, b, c] = [await newDestination("A"), await newDestination("B"), await newDestination("C")];
    for (const destinationId of [a, b, c]) await redirectOf(actions.addStop(form({ tripId, destinationId })));
    expect((await stopsOf(tripId)).map((s) => s.destinationId)).toEqual([a, b, c]);

    const third = (await stopsOf(tripId))[2];
    await redirectOf(actions.moveStop(form({ tripId, stopId: third.id, direction: "up" })));
    expect((await stopsOf(tripId)).map((s) => s.destinationId)).toEqual([a, c, b]);

    await redirectOf(actions.removeStop(form({ tripId, stopId: third.id })));
    expect((await stopsOf(tripId)).map((s) => s.destinationId)).toEqual([a, b]);

    // a stop added after a delete still goes last
    await redirectOf(actions.addStop(form({ tripId, destinationId: c })));
    expect((await stopsOf(tripId)).map((s) => s.destinationId)).toEqual([a, b, c]);
  });

  it("moving the first stop up does nothing", async () => {
    const tripId = await newTrip();
    const [a, b] = [await newDestination("A"), await newDestination("B")];
    for (const destinationId of [a, b]) await redirectOf(actions.addStop(form({ tripId, destinationId })));
    const first = (await stopsOf(tripId))[0];
    await redirectOf(actions.moveStop(form({ tripId, stopId: first.id, direction: "up" })));
    expect((await stopsOf(tripId)).map((s) => s.destinationId)).toEqual([a, b]);
  });

  it("refuses a destination that doesn't exist", async () => {
    const tripId = await newTrip();
    const to = await redirectOf(actions.addStop(form({ tripId, destinationId: crypto.randomUUID() })));
    expect(to).toBe(`/trips/${tripId}?error=destinationId`);
    expect(await stopsOf(tripId)).toHaveLength(0);
  });
});

describe("destinations and sources", () => {
  beforeEach(signIn);

  it("saves a private destination with coordinates", async () => {
    const to = await redirectOf(
      actions.createDestination(form({ name: "Home", latitude: "41.4", longitude: "-81.6", isPrivate: "on" })),
    );
    expect(to).toMatch(/^\/destinations\//);
    const [d] = await db.select().from(destinations);
    expect(d).toMatchObject({ name: "Home", latitude: 41.4, longitude: -81.6, isPrivate: true });
  });

  it("needs both coordinates or neither, in range", async () => {
    expect(await redirectOf(actions.createDestination(form({ name: "X", latitude: "41.4" })))).toBe(
      "/destinations?error=longitude",
    );
    expect(await redirectOf(actions.createDestination(form({ name: "X", latitude: "95", longitude: "0" })))).toBe(
      "/destinations?error=latitude",
    );
    expect(await db.select().from(destinations)).toHaveLength(0);
  });

  it("won't delete a destination that is a stop on a trip", async () => {
    const destinationId = await newDestination();
    await redirectOf(actions.addStop(form({ tripId: await newTrip(), destinationId })));
    expect(await redirectOf(actions.deleteDestination(form({ destinationId, confirm: "on" })))).toBe(
      `/destinations/${destinationId}?error=inUse`,
    );
    expect(await db.select().from(destinations)).toHaveLength(1);
  });

  it("adds a source with an http link and a checked date, and refuses javascript: links", async () => {
    const destinationId = await newDestination();
    const bad = form({ destinationId, url: "javascript:alert(1)", checkedOn: "2026-11-26" });
    expect(await redirectOf(actions.addSource(bad))).toBe(`/destinations/${destinationId}?error=url`);
    const noDate = form({ destinationId, url: "https://www.nps.gov/cuva/" });
    expect(await redirectOf(actions.addSource(noDate))).toBe(`/destinations/${destinationId}?error=checkedOn`);

    await redirectOf(actions.addSource(form({ destinationId, url: "https://www.nps.gov/cuva/", note: "Open dawn to dusk", checkedOn: "2026-11-26" })));
    const [s] = await db.select().from(sourceReferences);
    expect(s).toMatchObject({ url: "https://www.nps.gov/cuva/", note: "Open dawn to dusk", checkedOn: "2026-11-26" });

    await redirectOf(actions.deleteSource(form({ destinationId, sourceId: s.id })));
    expect(await db.select().from(sourceReferences)).toHaveLength(0);
  });
});
