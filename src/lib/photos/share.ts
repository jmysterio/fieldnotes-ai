import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { destinations, tripStops } from "@/lib/db/schema";
import { tripPhotos } from "./index";

const slug = (name: string) => name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 50).replace(/^-+|-+$/g, "") || "stop";

/**
 * A trip's photos that may leave the app, in stop order, each with the name it gets in a ZIP.
 * Photos at private stops are left out, and so is their stop number. The camera's file name is never used: it could say anything.
 */
export async function sharedPhotos(tripId: string) {
  const [stops, photos] = await Promise.all([
    db
      .select({ id: tripStops.id, name: destinations.name, isPrivate: destinations.isPrivate })
      .from(tripStops)
      .innerJoin(destinations, eq(destinations.id, tripStops.destinationId))
      .where(eq(tripStops.tripId, tripId))
      .orderBy(asc(tripStops.position)),
    tripPhotos(tripId),
  ]);
  const groups = [
    ...stops.filter((s) => !s.isPrivate).map((s, i) => ({ stopId: s.id as string | null, label: s.name, prefix: `stop-${i + 1}-${slug(s.name)}` })),
    { stopId: null, label: "Between stops", prefix: "between-stops" },
  ];
  const list = groups.flatMap((g) =>
    photos.filter((p) => p.stopId === g.stopId).map((p, i) => ({ ...p, label: g.label, file: `${g.prefix}-${i + 1}.jpg` })),
  );
  return { list, leftOut: photos.length - list.length };
}
