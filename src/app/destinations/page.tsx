import { asc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { createDestination } from "@/app/actions";
import { DestinationFields, Nav, Notes, primary } from "@/app/ui";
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
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <Nav current="destinations" />
      <h1 className="text-2xl font-semibold">Destinations</h1>
      <p className="text-sm text-zinc-600">Places you ride to. Save one once, then add it as a stop on any trip.</p>
      <Notes error={error} saved={saved} />

      <form action={createDestination} className="flex flex-col gap-3 rounded border border-zinc-300 p-4">
        <h2 className="font-semibold">New destination</h2>
        <DestinationFields />
        <button type="submit" className={primary}>Save destination</button>
      </form>

      {list.length === 0 ? (
        <p className="text-zinc-600">No destinations yet. Save the places you want to ride to.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-zinc-300 rounded border border-zinc-300">
          {list.map((d) => (
            <li key={d.id}>
              <Link href={`/destinations/${d.id}`} className="flex justify-between gap-3 p-3">
                <span className="font-medium">
                  {d.name}
                  {d.isPrivate && <span className="ml-2 rounded bg-zinc-200 px-2 text-xs font-normal">Private</span>}
                </span>
                <span className="text-right text-sm text-zinc-600">
                  {d.town}
                  <br />
                  {d.trips === 0 ? "Not on a trip yet" : `On ${d.trips} ${d.trips === 1 ? "trip" : "trips"}`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
