import { asc, desc, sql } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { denyUnlessOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { destinations, shots, sourceReferences, trips, tripStops } from "@/lib/db/schema";

/**
 * "Download my data": every trip, stop, shot, destination and source as one readable JSON file.
 * Private places are left out (name, town, coordinates, notes, sources, and their stops' shots). Sessions never go in.
 */
export async function GET(req: NextRequest) {
  const denied = await denyUnlessOwner(req);
  if (denied) return denied;

  // one snapshot, so a stop can't point at a place added after the places were read
  const rows = await db.transaction(
    async (tx) => ({
      trips: await tx.select().from(trips).orderBy(sql`${trips.tripDate} desc nulls first`, desc(trips.createdAt)),
      stops: await tx.select().from(tripStops).orderBy(asc(tripStops.position)),
      shots: await tx.select().from(shots).orderBy(asc(shots.createdAt)),
      places: await tx.select().from(destinations).orderBy(asc(destinations.name)),
      sources: await tx.select().from(sourceReferences).orderBy(desc(sourceReferences.checkedOn)),
    }),
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
  const place = new Map(rows.places.map((d) => [d.id, d]));

  const body = {
    exportedAt: new Date().toISOString(),
    privatePlacesLeftOut: rows.places.filter((d) => d.isPrivate).length,
    trips: rows.trips.map((t) => ({
      id: t.id,
      title: t.title,
      date: t.tripDate,
      routeLink: t.routeUrl,
      notes: t.notes,
      stops: rows.stops
        .filter((s) => s.tripId === t.id)
        .map((s) => {
          const d = place.get(s.destinationId)!;
          if (d.isPrivate) return { place: "Private place" };
          const mine = rows.shots.filter((shot) => shot.stopId === s.id);
          return { place: d.name, placeId: d.id, shots: mine.map((shot) => ({ shot: shot.text, done: shot.done })) };
        }),
    })),
    destinations: rows.places
      .filter((d) => !d.isPrivate)
      .map((d) => ({
        id: d.id,
        name: d.name,
        town: d.town,
        latitude: d.latitude,
        longitude: d.longitude,
        notes: d.notes,
        sources: rows.sources
          .filter((src) => src.destinationId === d.id)
          .map((src) => ({ url: src.url, note: src.note, checkedOn: src.checkedOn })),
      })),
  };

  const day = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD on the laptop's clock
  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="fieldbook-export-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
