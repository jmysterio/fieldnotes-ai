import { asc, desc, sql } from "drizzle-orm";
import Link from "next/link";
import { createDestination } from "@/app/actions";
import { Band, button, DestinationFields, Icon, Notes, panel, primary, PrivateTag } from "@/app/ui";
import { requireOwner } from "@/lib/auth";
import { formatDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { destinations, trips, tripStops } from "@/lib/db/schema";

type Place = { id: string; name: string; town: string; isPrivate: boolean };

export default async function DestinationsPage({ searchParams }: PageProps<"/destinations">) {
  await requireOwner();
  const { error, saved } = (await searchParams) as { error?: string; saved?: string };
  const places = await db
    .select({ id: destinations.id, name: destinations.name, town: destinations.town, isPrivate: destinations.isPrivate })
    .from(destinations)
    .orderBy(asc(destinations.name));
  const tripList = await db
    .select({ id: trips.id, title: trips.title, tripDate: trips.tripDate })
    .from(trips)
    .orderBy(sql`${trips.tripDate} desc nulls first`, desc(trips.createdAt));
  const links = await db.selectDistinct({ tripId: tripStops.tripId, destinationId: tripStops.destinationId }).from(tripStops);

  // A place on several trips shows under each one; groups are newest trip first, places A to Z.
  const byId = new Map(places.map((p) => [p.id, p]));
  const groups = tripList
    .map((t) => ({
      trip: t,
      places: links
        .filter((l) => l.tripId === t.id)
        .map((l) => byId.get(l.destinationId)!)
        .sort((a, b) => a.name.localeCompare(b.name)),
    }))
    .filter((g) => g.places.length > 0);
  const onATrip = new Set(links.map((l) => l.destinationId));
  const loose = places.filter((p) => !onATrip.has(p.id));

  return (
    <>
      <Band title="Destinations" current="destinations">
        <span>{places.length} {places.length === 1 ? "place" : "places"}</span>
      </Band>
      <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-10">
        <div className="flex max-w-4xl flex-col gap-6">
        <Notes error={error} saved={saved} />

        {/* open after a rejected save, so the message and the form show together */}
        <details open={!!error}>
          <summary className={`${button} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
            <Icon name="plus" className="size-4" /> New destination
          </summary>
          <form action={createDestination} className={`${panel} mt-3 flex max-w-xl flex-col gap-4`}>
            <DestinationFields />
            <button type="submit" className={primary}>Save destination</button>
          </form>
        </details>

        {places.length === 0 && <p className="text-muted">No destinations yet. Save the places you want to ride to.</p>}

        {groups.map((g, i) => (
          <Group key={g.trip.id} open={i === 0} title={g.trip.title} meta={formatDay(g.trip.tripDate)} places={g.places} />
        ))}
        {loose.length > 0 && <Group open title="Not on a trip yet" places={loose} />}
        </div>
      </main>
    </>
  );
}

function Group({ title, meta, places, open }: { title: string; meta?: string; places: Place[]; open: boolean }) {
  return (
    <details open={open} className="group border-t border-band">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 py-3 hover:bg-white sm:px-3 [&::-webkit-details-marker]:hidden">
        <Icon name="chevron" className="size-5 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
        <span className="flex-1 text-lg font-extrabold">{title}</span>
        <span className="text-sm font-medium text-muted tabular-nums">
          {meta && <>{meta} · </>}{places.length} {places.length === 1 ? "place" : "places"}
        </span>
      </summary>
      <ul className="mb-2 border-t border-rule">
        {places.map((d) => (
          <li key={d.id} className="border-b border-rule">
            <Link href={`/destinations/${d.id}`} className="group/row flex flex-wrap items-baseline justify-between gap-x-4 py-3 pl-8 hover:bg-white sm:pr-3 sm:pl-11">
              <span className="font-bold">
                <span className="group-hover/row:underline">{d.name}</span>
                {d.isPrivate && <PrivateTag />}
              </span>
              {d.town && <span className="text-sm text-muted">{d.town}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </details>
  );
}
