import { asc, desc, eq, inArray } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { setFavorite } from "@/app/actions";
import { PhotoLink } from "@/app/photo";
import { Band, button, h2, Icon, link, Notes, PrivateTag, SourceLink } from "@/app/ui";
import { requireOwner } from "@/lib/auth";
import { formatDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { destinations, sourceReferences, trips, tripStops } from "@/lib/db/schema";
import { isId } from "@/lib/form";
import { storageReady, tripPhotos } from "@/lib/photos";

type Photo = Awaited<ReturnType<typeof tripPhotos>>[number];

/** The trip read back after the ride: the story, then each stop with its own photos. */
export default async function TimelinePage({ params, searchParams }: PageProps<"/trips/[id]/timeline">) {
  await requireOwner();
  const { id } = await params;
  const { saved } = (await searchParams) as { saved?: string };
  if (!isId(id)) notFound();
  const [trip] = await db.select().from(trips).where(eq(trips.id, id));
  if (!trip) notFound();

  const [stops, photos, ready] = await Promise.all([
    db
      .select({ id: tripStops.id, destinationId: destinations.id, name: destinations.name, town: destinations.town, isPrivate: destinations.isPrivate, notes: destinations.notes, research: destinations.research })
      .from(tripStops)
      .innerJoin(destinations, eq(destinations.id, tripStops.destinationId))
      .where(eq(tripStops.tripId, id))
      .orderBy(asc(tripStops.position)),
    tripPhotos(id),
    storageReady(),
  ]);
  const sources = stops.length
    ? await db.select().from(sourceReferences).where(inArray(sourceReferences.destinationId, stops.map((s) => s.destinationId))).orderBy(desc(sourceReferences.checkedOn))
    : [];
  const between = photos.filter((p) => p.stopId === null);

  return (
    <>
      <Band title={trip.title} current="trips">
        <span>{formatDay(trip.tripDate, "No date yet")}</span>
        <span>{stops.length} {stops.length === 1 ? "stop" : "stops"}</span>
        <span>{photos.length} {photos.length === 1 ? "photo" : "photos"}</span>
      </Band>
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-5 py-8 sm:px-10">
        <Notes saved={saved} />
        <Link href={`/trips/${trip.id}`} className={`${link} self-start`}>Edit this trip</Link>
        {!ready && photos.length > 0 && (
          <p className="border-2 border-band bg-white p-4 font-semibold">The photo folder can&apos;t be reached, so photos don&apos;t show. Everything else is here.</p>
        )}
        <Story title="Ride report" text={trip.rideReport} />
        <Story title="Trip notes" text={trip.notes} />

        <section aria-labelledby="stops" className="flex flex-col gap-5">
          <h2 id="stops" className={h2}>Stops</h2>
          {stops.length === 0 ? (
            <p className="text-muted">No stops on this trip yet.</p>
          ) : (
            <ol>
              {stops.map((s, i) => {
                const links = sources.filter((src) => src.destinationId === s.destinationId);
                return (
                  <li key={s.id} id={`stop-${s.id}`} className="relative grid scroll-mt-4 grid-cols-[48px_1fr] gap-4 pb-10">
                    {i < stops.length - 1 && <span aria-hidden="true" className="absolute top-6 bottom-0 left-[22px] w-1 bg-route" />}
                    <span aria-hidden="true" className="z-[1] flex size-12 items-center justify-center rounded-full border-4 border-paper bg-route text-xl font-extrabold text-white tabular-nums">
                      {i + 1}
                    </span>
                    <div className="flex min-w-0 flex-col gap-3 pt-1.5">
                      <div>
                        <h3 className="text-xl leading-tight font-extrabold">
                          <span className="sr-only">Stop {i + 1}: </span>
                          <Link href={`/destinations/${s.destinationId}`} className="hover:underline">{s.name}</Link>
                          {s.isPrivate && <PrivateTag />}
                        </h3>
                        {s.town && <p className="text-muted">{s.town}</p>}
                      </div>
                      {s.notes && <p className="max-w-[70ch] whitespace-pre-line">{s.notes}</p>}
                      {s.research && (
                        <details className="group">
                          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
                            <Icon name="chevron" className="size-4 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none" />
                            Research
                          </summary>
                          <p className="max-w-[70ch] whitespace-pre-line">{s.research}</p>
                        </details>
                      )}
                      {links.length > 0 && (
                        <ul aria-label={`Sources for ${s.name}`} className="flex flex-col gap-2 text-sm">
                          {links.map((src) => (
                            <li key={src.id}><SourceLink url={src.url} />{src.note && <> {src.note}</>}</li>
                          ))}
                        </ul>
                      )}
                      <PhotoGrid tripId={trip.id} list={photos.filter((p) => p.stopId === s.id)} ready={ready} />
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        {between.length > 0 && (
          <section aria-labelledby="between" className="flex flex-col gap-3 border-t border-rule pt-6">
            <h2 id="between" className={h2}>Between stops</h2>
            <PhotoGrid tripId={trip.id} list={between} ready={ready} />
          </section>
        )}
      </main>
    </>
  );
}

function Story({ title, text }: { title: string; text: string | null }) {
  if (!text) return null;
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className={h2}>{title}</h2>
      <p className="max-w-[70ch] whitespace-pre-line">{text}</p>
    </section>
  );
}

function PhotoGrid({ tripId, list, ready }: { tripId: string; list: Photo[]; ready: boolean }) {
  if (list.length === 0) return null;
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {list.map((p) => (
        <li key={p.id} id={`photo-${p.id}`} className="flex min-w-0 scroll-mt-4 flex-col border border-rule bg-white">
          <PhotoLink photo={p} ready={ready} />
          <p className="px-2 pt-2 text-sm text-muted tabular-nums">{p.takenAt ?? "Time unknown"}</p>
          <form action={setFavorite} className="p-2">
            <input type="hidden" name="tripId" value={tripId} />
            <input type="hidden" name="photoId" value={p.id} />
            {!p.favorite && <input type="hidden" name="favorite" value="on" />}
            <button type="submit" aria-pressed={p.favorite} aria-label={`Favorite ${p.name}`} className={`${button} w-full text-sm`}>
              <Icon name="star" className={`size-4 ${p.favorite ? "fill-current" : ""}`} /> Favorite
            </button>
          </form>
        </li>
      ))}
    </ul>
  );
}
