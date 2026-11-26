import { asc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { createDestination } from "@/app/actions";
import { Band, DestinationFields, h2, Notes, panel, primary, PrivateTag } from "@/app/ui";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { destinations, tripStops } from "@/lib/db/schema";

export default async function DestinationsPage({ searchParams }: PageProps<"/destinations">) {
  await requireOwner();
  const { error, saved } = (await searchParams) as { error?: string; saved?: string };
  const list = await db
    .select({
      id: destinations.id,
      name: destinations.name,
      town: destinations.town,
      isPrivate: destinations.isPrivate,
      trips: sql<number>`count(distinct ${tripStops.tripId})::int`,
    })
    .from(destinations)
    .leftJoin(tripStops, eq(tripStops.destinationId, destinations.id))
    .groupBy(destinations.id)
    .orderBy(asc(destinations.name));

  return (
    <>
      <Band title="Destinations" current="destinations">
        <span>{list.length} {list.length === 1 ? "place" : "places"}</span>
        <span>Save one once, then add it as a stop on any trip</span>
      </Band>
      <main className="mx-auto grid w-full max-w-7xl gap-8 px-5 py-8 sm:px-10 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-6">
          <Notes error={error} saved={saved} />
          {list.length === 0 ? (
            <p className="text-muted">No destinations yet. Save the places you want to ride to.</p>
          ) : (
            <ul className="border-t border-rule">
              {list.map((d) => (
                <li key={d.id} className="border-b border-rule">
                  <Link href={`/destinations/${d.id}`} className="group flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-4 hover:bg-white sm:px-3">
                    <span className="text-xl font-extrabold">
                      <span className="group-hover:underline">{d.name}</span>
                      {d.isPrivate && <PrivateTag />}
                      {d.town && <span className="block text-base font-medium text-muted">{d.town}</span>}
                    </span>
                    <span className="text-sm font-medium text-muted">
                      {d.trips === 0 ? "Not on a trip yet" : `On ${d.trips} ${d.trips === 1 ? "trip" : "trips"}`}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <aside>
          <form action={createDestination} className={`${panel} flex flex-col gap-4`}>
            <h2 className={h2}>New destination</h2>
            <DestinationFields />
            <button type="submit" className={primary}>Save destination</button>
          </form>
        </aside>
      </main>
    </>
  );
}
