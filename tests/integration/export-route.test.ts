import { NextRequest } from "next/server";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { GET as exportData } from "@/app/api/export/route";
import { exportSchema } from "../export-schema";
import { createSession, SESSION_COOKIE } from "@/lib/auth/session";
import { db, sql } from "@/lib/db";
import { destinations, sessions, shots, sourceReferences, trips, tripStops } from "@/lib/db/schema";

const request = (token?: string) =>
  new NextRequest("http://localhost:3000/api/export", token ? { headers: { cookie: `${SESSION_COOKIE}=${token}` } } : {});

beforeEach(async () => {
  await db.delete(tripStops);
  await db.delete(sourceReferences);
  await db.delete(trips);
  await db.delete(destinations);
  await db.delete(sessions);
});
afterAll(async () => {
  await sql.end();
});

describe("GET /api/export", () => {
  it("returns 401 and no data when signed out", async () => {
    await db.insert(trips).values({ title: "Secret loop" });
    const res = await exportData(request());
    expect(res.status).toBe(401);
    expect(await res.text()).not.toContain("Secret loop");
  });

  it("downloads trips, stops, shots, destinations and sources, and leaves private places out", async () => {
    const [trip] = await db
      .insert(trips)
      .values({ title: "Valley loop", tripDate: "2026-11-28", routeUrl: "https://maps.app.goo.gl/example", notes: "Bring rain gear", status: "completed", rideReport: "Wet, worth it" })
      .returning();
    const [falls] = await db
      .insert(destinations)
      .values({ name: "Brandywine Falls", town: "Sagamore Hills", latitude: 41.27, longitude: -81.54, research: "65 feet tall" })
      .returning();
    const [hidden] = await db
      .insert(destinations)
      .values({ name: "Friend's garage", town: "Hiddenville", latitude: 41.111, longitude: -81.222, isPrivate: true, notes: "Gate code 1234", research: "Alarm on the left" })
      .returning();
    await db.insert(sourceReferences).values([
      { destinationId: falls.id, url: "https://www.nps.gov/example", checkedOn: "2026-11-20" },
      { destinationId: hidden.id, url: "https://private.example/garage", checkedOn: "2026-11-20" },
    ]);
    const [first, second] = await db
      .insert(tripStops)
      .values([
        { tripId: trip.id, destinationId: falls.id, position: 1 },
        { tripId: trip.id, destinationId: hidden.id, position: 2 },
      ])
      .returning();
    await db.insert(shots).values([
      { stopId: first.id, text: "Falls from the deck", done: true },
      { stopId: second.id, text: "Bike by the garage door" },
    ]);

    const res = await exportData(request(await createSession()));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-disposition")).toMatch(/^attachment; filename="fieldbook-export-\d{4}-\d{2}-\d{2}\.json"$/);
    expect(res.headers.get("cache-control")).toBe("no-store");

    const text = await res.text();
    for (const secret of ["Friend's garage", "Hiddenville", "41.111", "-81.222", "Gate code", "private.example", "garage door", "Alarm on", "maps.app.goo.gl", "routeLink", hidden.id]) {
      expect(text).not.toContain(secret);
    }
    const data = exportSchema.parse(JSON.parse(text));
    expect(data.privatePlacesLeftOut).toBe(1);
    expect(data.trips).toEqual([
      {
        id: trip.id,
        title: "Valley loop",
        date: "2026-11-28",
        status: "completed",
        notes: "Bring rain gear",
        rideReport: "Wet, worth it",
        stops: [
          { place: "Brandywine Falls", placeId: falls.id, shots: [{ shot: "Falls from the deck", done: true }] },
          { place: "Private place" },
        ],
        photos: [],
        movedTo: null,
        checklist: [],
        drafts: [],
      },
    ]);
    expect(data.destinations).toEqual([
      {
        id: falls.id,
        name: "Brandywine Falls",
        town: "Sagamore Hills",
        latitude: 41.27,
        longitude: -81.54,
        notes: "",
        research: "65 feet tall",
        sources: [{ url: "https://www.nps.gov/example", note: "", checkedOn: "2026-11-20" }],
      },
    ]);
    expect(Object.keys(data)).not.toContain("sessions");
  });

  it("downloads nothing when the owner's own text names a private place, and points at the page to fix", async () => {
    await db.insert(destinations).values({ name: "Friend's garage", isPrivate: true });
    const [trip] = await db.insert(trips).values({ title: "Loop", rideReport: "Fuel, then\nFRIEND'S\ngarage for coffee" }).returning();
    const token = await createSession();
    const blocked = await exportData(request(token));
    expect(blocked.status).toBe(303);
    expect(blocked.headers.get("location")).toBe(`/trips/${trip.id}?error=exportBlocked`);
    expect(await blocked.text()).toBe("");

    await db.update(trips).set({ rideReport: null });
    const [falls] = await db.insert(destinations).values({ name: "Falls", research: "Near zzhometown" }).returning();
    expect((await exportData(request(token))).headers.get("location")).toBe(`/destinations/${falls.id}?error=exportBlocked`);
  });

  it("a private place called Private place doesn't trip over the app's own label", async () => {
    const [hidden] = await db.insert(destinations).values({ name: "Private place", isPrivate: true }).returning();
    const [trip] = await db.insert(trips).values({ title: "Loop" }).returning();
    await db.insert(tripStops).values({ tripId: trip.id, destinationId: hidden.id, position: 1 });
    expect((await exportData(request(await createSession()))).status).toBe(200);
  });
});
