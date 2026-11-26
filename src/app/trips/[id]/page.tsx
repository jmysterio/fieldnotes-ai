import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addStop, deleteTrip, moveStop, removeStop, updateTrip } from "@/app/actions";
import { button, DeleteForm, input, label, Nav, Notes, primary } from "@/app/ui";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { destinations, trips, tripStops } from "@/lib/db/schema";
import { isId } from "@/lib/form";

export default async function TripPage({ params, searchParams }: PageProps<"/trips/[id]">) {
  await requireOwner();
  const { id } = await params;
  const { error, saved } = (await searchParams) as { error?: string; saved?: string };
  if (!isId(id)) notFound();
  const [trip] = await db.select().from(trips).where(eq(trips.id, id));
  if (!trip) notFound();

  const stops = await db
    .select({ id: tripStops.id, destinationId: destinations.id, name: destinations.name, town: destinations.town, isPrivate: destinations.isPrivate })
    .from(tripStops)
    .innerJoin(destinations, eq(destinations.id, tripStops.destinationId))
    .where(eq(tripStops.tripId, id))
    .orderBy(asc(tripStops.position));
  const allDestinations = await db
    .select({ id: destinations.id, name: destinations.name, town: destinations.town })
    .from(destinations)
    .orderBy(asc(destinations.name));

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <Nav current="trips" />
      <div>
        <h1 className="text-2xl font-semibold">{trip.title}</h1>
        <p className="text-zinc-600">{trip.tripDate ?? "No date yet"}</p>
      </div>
      <Notes error={error} saved={saved} />

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold">Stops on this trip</h2>
        <p className="text-sm text-zinc-600">A stop is one of your saved destinations, placed on this trip in the order you&apos;ll visit it.</p>
        {stops.length === 0 && <p className="text-zinc-600">No stops yet. Add the first one below.</p>}
        {stops.length > 0 && <ol className="flex flex-col divide-y divide-zinc-300 rounded border border-zinc-300">
          {stops.map((s, i) => (
            <li key={s.id} className="flex flex-wrap items-center gap-2 p-3">
              <span className="font-medium">
                Stop {i + 1}: <Link href={`/destinations/${s.destinationId}`} className="underline">{s.name}</Link>
                {s.town && <span className="font-normal text-zinc-600"> · {s.town}</span>}
                {s.isPrivate && <span className="ml-2 rounded bg-zinc-200 px-2 text-xs">Private</span>}
              </span>
              <span className="ml-auto flex gap-1">
                {(["up", "down"] as const).map((direction) => (
                  <form key={direction} action={moveStop}>
                    <input type="hidden" name="tripId" value={trip.id} />
                    <input type="hidden" name="stopId" value={s.id} />
                    <input type="hidden" name="direction" value={direction} />
                    <button
                      type="submit"
                      className={button}
                      disabled={direction === "up" ? i === 0 : i === stops.length - 1}
                      aria-label={`Move stop ${i + 1} ${direction}`}
                    >
                      {direction === "up" ? "↑" : "↓"}
                    </button>
                  </form>
                ))}
                <form action={removeStop}>
                  <input type="hidden" name="tripId" value={trip.id} />
                  <input type="hidden" name="stopId" value={s.id} />
                  <button type="submit" className={button} aria-label={`Remove stop ${i + 1}`}>Remove</button>
                </form>
              </span>
            </li>
          ))}
        </ol>}
        {allDestinations.length === 0 ? (
          <p>
            <Link href="/destinations" className="underline">Add a destination</Link> first, then come back to add it as a stop.
          </p>
        ) : (
          <form action={addStop} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="tripId" value={trip.id} />
            <label className={`${label} flex-1`}>
              Add a stop
              <select name="destinationId" required className={input} defaultValue="">
                <option value="" disabled>Choose a destination</option>
                {allDestinations.map((d) => (
                  <option key={d.id} value={d.id}>{d.town ? `${d.name} (${d.town})` : d.name}</option>
                ))}
              </select>
            </label>
            <button type="submit" className={primary}>Add stop</button>
          </form>
        )}
        {allDestinations.length > 0 && (
          <p className="text-sm">
            Not in the list? <Link href="/destinations" className="underline">Save a new destination</Link>, then add it here.
          </p>
        )}
      </section>

      <form action={updateTrip} className="flex flex-col gap-3 rounded border border-zinc-300 p-4">
        <h2 className="font-semibold">Trip details</h2>
        <input type="hidden" name="tripId" value={trip.id} />
        <label className={label}>Name<input name="title" required maxLength={200} defaultValue={trip.title} className={input} /></label>
        <label className={label}>Date (optional)<input name="tripDate" type="date" defaultValue={trip.tripDate ?? ""} className={input} /></label>
        <label className={label}>Notes<textarea name="notes" rows={4} maxLength={5000} defaultValue={trip.notes} className={input} /></label>
        <button type="submit" className={primary}>Save trip</button>
      </form>

      <DeleteForm action={deleteTrip} hidden={{ tripId: trip.id }} what="trip" />
    </main>
  );
}
