import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addShot, addStop, deleteTrip, moveStop, removeShot, removeStop, setShotDone, setTripCompleted, updateTrip } from "@/app/actions";
import { KeepForm } from "@/app/keep-form";
import { ShowMap } from "./map";
import { TripPhotos } from "./photos";
import { Band, button, DeleteForm, h2, Icon, input, label, link, Notes, panel, primary, PrivateTag, SourceLink } from "@/app/ui";
import { requireOwner } from "@/lib/auth";
import { formatDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { destinations, shots, sourceReferences, trips, tripStops } from "@/lib/db/schema";
import { isId } from "@/lib/form";
import { routeMap } from "@/lib/route-map";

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
  const allTrips = await db
    .select({ id: trips.id, title: trips.title, tripDate: trips.tripDate, stops: sql<number>`count(${tripStops.id})::int` })
    .from(trips)
    .leftJoin(tripStops, eq(tripStops.tripId, trips.id))
    .groupBy(trips.id)
    .orderBy(sql`${trips.tripDate} desc nulls first`, desc(trips.createdAt));
  const stopPlaces = stops.filter((s, i) => stops.findIndex((x) => x.destinationId === s.destinationId) === i);
  const sources = stopPlaces.length
    ? await db
        .select()
        .from(sourceReferences)
        .where(inArray(sourceReferences.destinationId, stopPlaces.map((s) => s.destinationId)))
        .orderBy(desc(sourceReferences.checkedOn))
    : [];
  const stopShots = stops.length
    ? await db.select().from(shots).where(inArray(shots.stopId, stops.map((s) => s.id))).orderBy(asc(shots.createdAt))
    : [];
  const map = await routeMap(id);
  const sourceCount = (destinationId: string) => sources.filter((src) => src.destinationId === destinationId).length;
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

  return (
    <>
      <Band title={trip.title} current="trips">
        <span>{formatDay(trip.tripDate, "No date yet")}</span>
        <span>{stops.length} {stops.length === 1 ? "stop" : "stops"}</span>
        <span>{trip.status === "completed" ? "Completed" : "Planned"}</span>
      </Band>
      <main className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-8 sm:px-10 lg:grid-cols-[240px_1fr_360px] lg:grid-rows-[auto_1fr] lg:items-start">
        <section aria-labelledby="route" className="flex min-w-0 flex-col gap-5 lg:col-start-2 lg:row-start-1">
          <Notes error={error} saved={saved} />
          <div>
            <h2 id="route" className={h2}>Route</h2>
            <p className="mt-1 text-sm text-muted">Your saved destinations, in the order you&apos;ll ride to them.</p>
          </div>
          {trip.routeUrl ? (
            <a href={trip.routeUrl} target="_blank" rel="noopener noreferrer" className={`${primary} self-start`}>
              <Icon name="external" /> Open route
            </a>
          ) : (
            <p className="text-sm text-muted">No route link yet. Add one in Trip details.</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Link href={`/trips/${trip.id}/timeline`} className={button}>View timeline</Link>
            {trip.status === "completed" && <Link href={`/trips/${trip.id}/checklist`} className={button}>Open checklist</Link>}
            <Link href={`/trips/${trip.id}/drafts/youtube-video`} className={button}>Write posts</Link>
          </div>
          <form action={setTripCompleted}>
            <input type="hidden" name="tripId" value={trip.id} />
            {trip.status === "planned" && <input type="hidden" name="completed" value="on" />}
            <button type="submit" className={button}>
              {trip.status === "planned" ? <><Icon name="check" className="size-4" /> Mark completed</> : "Mark planned"}
            </button>
          </form>

          {stops.length === 0 ? (
            <p className="text-muted">No stops yet. Add the first one below.</p>
          ) : (
            <ol className="relative">
              {stops.map((s, i) => (
                <li key={s.id} id={`stop-${s.id}`} className="relative grid scroll-mt-4 grid-cols-[48px_1fr] gap-4 pb-6">
                  {i < stops.length - 1 && <span aria-hidden="true" className="absolute top-6 bottom-0 left-[22px] w-1 bg-route" />}
                  <span aria-hidden="true" className="z-[1] flex size-12 items-center justify-center rounded-full border-4 border-paper bg-route text-xl font-extrabold text-white tabular-nums">
                    {i + 1}
                  </span>
                  <div className="min-w-0 pt-1.5">
                    <p className="text-xl leading-tight font-extrabold">
                      <span className="sr-only">Stop {i + 1}: </span>
                      <Link href={`/destinations/${s.destinationId}`} className="hover:underline">{s.name}</Link>
                      {s.isPrivate && <PrivateTag />}
                    </p>
                    <p className="text-muted">
                      {[s.town, sourceCount(s.destinationId) ? plural(sourceCount(s.destinationId), "source") : "No sources yet"].filter(Boolean).join(" · ")}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {(["up", "down"] as const).map((direction) => (
                        <form key={direction} action={moveStop}>
                          <input type="hidden" name="tripId" value={trip.id} />
                          <input type="hidden" name="stopId" value={s.id} />
                          <input type="hidden" name="direction" value={direction} />
                          <button
                            type="submit"
                            className={`${button} w-11 px-0`}
                            disabled={direction === "up" ? i === 0 : i === stops.length - 1}
                            aria-label={`Move stop ${i + 1} ${direction}`}
                          >
                            <Icon name={direction} />
                          </button>
                        </form>
                      ))}
                      <form action={removeStop}>
                        <input type="hidden" name="tripId" value={trip.id} />
                        <input type="hidden" name="stopId" value={s.id} />
                        <button type="submit" className={button} aria-label={`Remove stop ${i + 1}`}>
                          <Icon name="remove" className="size-4" /> Remove
                        </button>
                      </form>
                    </div>
                    <ShotList tripId={trip.id} stopId={s.id} stop={i + 1} list={stopShots.filter((shot) => shot.stopId === s.id)} />
                  </div>
                </li>
              ))}
            </ol>
          )}

          {allDestinations.length === 0 ? (
            <p>
              <Link href="/destinations" className={link}>Add a destination</Link> first, then come back to add it as a stop.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              <form action={addStop} className="flex flex-wrap items-end gap-3">
                <input type="hidden" name="tripId" value={trip.id} />
                <label className={`${label} min-w-56 flex-1`}>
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
              <p className="text-sm">
                Not in the list? <Link href="/destinations" className={link}>Save a new destination</Link>, then add it here.
              </p>
            </div>
          )}

          {map.stops.length > 0 && (
            <section aria-labelledby="map" className={`${panel} flex flex-col gap-3`}>
              <h2 id="map" className={h2}>Map</h2>
              {map.why && <p>{map.why}</p>}
              {map.url && (
                <>
                  <ShowMap key={map.url} url={map.url} />
                  <p className="text-sm text-muted">
                    Showing the map sends these stops to Google. The route begins at the public starting point you set up, and may differ from your saved route link.
                  </p>
                  {map.notes.map((n) => <p key={n} className="text-sm font-semibold">{n}</p>)}
                </>
              )}
              <ol className="list-decimal pl-5">
                {map.stops.map((name, i) => <li key={i} className="break-words">{name}</li>)}
              </ol>
              {stops.length > map.stops.length && <p className="text-sm text-muted">Private stops are never on the map or in this list.</p>}
            </section>
          )}

          <TripPhotos tripId={trip.id} stops={stops.map((s, i) => ({ id: s.id, label: `Stop ${i + 1}: ${s.name}` }))} />
        </section>

        <aside aria-labelledby="sources" className="flex flex-col gap-4 lg:col-start-3 lg:row-span-2 lg:row-start-1">
          <h2 id="sources" className={h2}>Sources for these stops</h2>
          {sources.length === 0 ? (
            <p className="text-sm text-muted">None yet. Open a stop to add the links you checked for hours, rules or directions.</p>
          ) : (
            stopPlaces.map((s) => {
              const mine = sources.filter((src) => src.destinationId === s.destinationId);
              if (mine.length === 0) return null;
              return (
                <div key={s.destinationId} className={panel}>
                  <h3 className="font-extrabold">{s.name}</h3>
                  <ul className="mt-2 flex flex-col gap-3">
                    {mine.map((src) => (
                      <li key={src.id} className="text-sm">
                        <SourceLink url={src.url} />
                        {src.note && <p className="mt-0.5">{src.note}</p>}
                        <p className="text-muted tabular-nums">Checked {formatDay(src.checkedOn)}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })
          )}
          <KeepForm action={updateTrip} className={`${panel} flex flex-col gap-4`}>
            <h2 className={h2}>Trip details</h2>
            <input type="hidden" name="tripId" value={trip.id} />
            <label className={label}>Name<input name="title" required maxLength={200} defaultValue={trip.title} className={input} /></label>
            <label className={label}>Date (optional)<input name="tripDate" type="date" defaultValue={trip.tripDate ?? ""} className={input} /></label>
            <div className="flex flex-col gap-1.5">
              <label className={label}>
                Google Maps route link (optional)
                <input name="routeUrl" type="url" inputMode="url" maxLength={2000} placeholder="https://maps.app.goo.gl/…" defaultValue={trip.routeUrl} aria-describedby="route-hint" className={input} />
              </label>
              <p id="route-hint" className="text-sm text-muted">In Google Maps, plan the route, tap Share, copy the link, and paste it here. Start it somewhere public, not at home: the app can&apos;t see inside a short link.</p>
            </div>
            <label className={label}>Notes<textarea name="notes" rows={5} maxLength={5000} defaultValue={trip.notes} className={`${input} max-w-[70ch]`} /></label>
            <label className={label}>Ride report<textarea name="rideReport" rows={10} maxLength={20000} placeholder="What happened, written after the ride" defaultValue={trip.rideReport ?? ""} className={`${input} max-w-[70ch]`} /></label>
            <button type="submit" className={`${primary} self-start`}>Save trip</button>
          </KeepForm>
        </aside>

        <div className="flex flex-col gap-2 lg:col-start-2 lg:row-start-2">
          <DeleteForm action={deleteTrip} hidden={{ tripId: trip.id }} what="trip" />
          <p className="text-sm text-muted">Its stops, shot lists and photo copies go with it.</p>
        </div>

        <nav aria-labelledby="all-trips" className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <h2 id="all-trips" className="mb-2 text-sm font-bold text-muted">All trips</h2>
          <ul className="border-t border-rule">
            {allTrips.map((t) => (
              <li key={t.id} className="border-b border-rule">
                <Link
                  href={`/trips/${t.id}`}
                  aria-current={t.id === trip.id ? "page" : undefined}
                  className={`block py-2.5 hover:underline ${t.id === trip.id ? "font-extrabold" : "font-medium"}`}
                >
                  {t.title}
                  <span className="block text-sm font-normal text-muted tabular-nums">{formatDay(t.tripDate)} · {plural(t.stops, "stop")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
    </>
  );
}

/** The shots to get at one stop. Starts open once it has any, so ticking one off keeps it open. */
function ShotList({ tripId, stopId, stop, list }: { tripId: string; stopId: string; stop: number; list: (typeof shots.$inferSelect)[] }) {
  const done = list.filter((shot) => shot.done).length;
  return (
    <details open={list.length > 0} className="group mt-2">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
        <Icon name="chevron" className="size-4 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
        Shot list
        <span className="text-sm font-medium text-muted tabular-nums">{list.length ? `${done} of ${list.length} done` : "none yet"}</span>
      </summary>
      {list.length > 0 && (
        <ul className="border-t border-rule">
          {list.map((shot) => (
            <li key={shot.id} className="flex items-center gap-2 border-b border-rule py-1">
              <form action={setShotDone}>
                <input type="hidden" name="tripId" value={tripId} />
                <input type="hidden" name="stopId" value={stopId} />
                <input type="hidden" name="shotId" value={shot.id} />
                {!shot.done && <input type="hidden" name="done" value="on" />}
                <button
                  type="submit"
                  aria-pressed={shot.done}
                  aria-label={`Got it: ${shot.text}`}
                  className={`inline-flex size-11 shrink-0 items-center justify-center border border-band ${shot.done ? "bg-band text-white hover:bg-[#333]" : "bg-white hover:bg-paper"}`}
                >
                  {shot.done && <Icon name="check" />}
                </button>
              </form>
              <span className={`min-w-0 flex-1 break-words ${shot.done ? "text-muted line-through" : ""}`}>{shot.text}</span>
              <form action={removeShot}>
                <input type="hidden" name="tripId" value={tripId} />
                <input type="hidden" name="stopId" value={stopId} />
                <input type="hidden" name="shotId" value={shot.id} />
                <button type="submit" className={`${button} w-11 px-0`} aria-label={`Remove shot: ${shot.text}`}>
                  <Icon name="remove" className="size-4" />
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <form action={addShot} className="mt-2 flex gap-2">
        <input type="hidden" name="tripId" value={tripId} />
        <input type="hidden" name="stopId" value={stopId} />
        <label className="min-w-0 flex-1">
          <span className="sr-only">New shot for stop {stop}</span>
          <input name="shot" required maxLength={200} placeholder="Bike by the falls sign" className={input} />
        </label>
        <button type="submit" className={button} aria-label={`Add shot to stop ${stop}`}>
          <Icon name="plus" className="size-4" /> Add
        </button>
      </form>
    </details>
  );
}
