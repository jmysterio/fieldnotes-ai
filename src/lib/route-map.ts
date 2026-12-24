import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { destinations, tripStops } from "@/lib/db/schema";
import { assertNoHomeData, HomeDataError } from "@/lib/home-guard";

/** Google's own limit for one map: https://developers.google.com/maps/documentation/embed/embedding-map */
const MAX_WAYPOINTS = 20;

type Place = { name: string; town: string | null; latitude: number | null; longitude: number | null };
export type RouteMap = {
  /** Public stops in riding order. Always worth showing, with or without a map. */
  stops: string[];
  /** Null when there's no map to show; `why` says so in plain words. */
  url: string | null;
  why: string | null;
  notes: string[];
};

/** A name alone could be anywhere in the world, so it needs a town or coordinates. */
const spot = (p: Place) =>
  p.latitude !== null && p.longitude !== null ? `${p.latitude},${p.longitude}` : p.town?.trim() ? `${p.name}, ${p.town}`.replaceAll("|", " ") : null; // "|" is what separates stops

/**
 * The address of the embedded map. It starts from MAP_PROXY_START, a public place the owner picked, never home.
 * Private stops are never read from the database here. Never log the address: it holds the key and the start.
 */
export async function routeMap(tripId: string, env: Record<string, string | undefined> = process.env): Promise<RouteMap> {
  const places: Place[] = await db
    .select({ name: destinations.name, town: destinations.town, latitude: destinations.latitude, longitude: destinations.longitude })
    .from(tripStops)
    .innerJoin(destinations, eq(destinations.id, tripStops.destinationId))
    .where(and(eq(tripStops.tripId, tripId), eq(destinations.isPrivate, false)))
    .orderBy(asc(tripStops.position));
  const stops = places.map((p) => p.name);
  const none = (why: string): RouteMap => ({ stops, url: null, why, notes: [] });

  const key = env.GOOGLE_MAPS_EMBED_KEY?.trim();
  const origin = env.MAP_PROXY_START?.trim();
  if (!key || !origin) return none("The map isn't set up yet.");
  const spots = places.map(spot).filter((s) => s !== null);
  if (spots.length < 2) return none("The map needs at least two public stops with a town or coordinates.");

  const waypoints = spots.slice(0, -1).slice(0, MAX_WAYPOINTS);
  const query = new URLSearchParams({ key, origin, destination: spots.at(-1)!, waypoints: waypoints.join("|"), mode: "driving" });
  const url = `https://www.google.com/maps/embed/v1/directions?${query}`;
  try {
    await assertNoHomeData(url, "map");
  } catch (e) {
    if (e instanceof HomeDataError) return none("No map, because a stop or the starting point names a private place or something on your home list.");
    throw e;
  }
  const unplaced = places.length - spots.length;
  const skipped = spots.length - 1 - waypoints.length;
  return {
    stops,
    url,
    why: null,
    notes: [
      unplaced > 0 && `${unplaced} ${unplaced === 1 ? "stop has" : "stops have"} no town or coordinates, so the map skips ${unplaced === 1 ? "it" : "them"}.`,
      skipped > 0 && `A map can hold ${MAX_WAYPOINTS + 1} stops. This one skips ${skipped} just before the last.`,
    ].filter((n): n is string => !!n),
  };
}
