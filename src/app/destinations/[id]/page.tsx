import { desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { addSource, deleteDestination, deleteSource, updateDestination } from "@/app/actions";
import { KeepForm } from "@/app/keep-form";
import { PhotoLink } from "@/app/photo";
import { Band, button, DeleteForm, DestinationFields, h2, Icon, input, label, link, Notes, panel, primary, PrivateTag, SourceLink } from "@/app/ui";
import { requireOwner } from "@/lib/auth";
import { formatDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { destinations, sourceReferences, trips } from "@/lib/db/schema";
import { isId } from "@/lib/form";
import { stopPhotos, storageReady } from "@/lib/photos";

export default async function DestinationPage({ params, searchParams }: PageProps<"/destinations/[id]">) {
  await requireOwner();
  const { id } = await params;
  const { error, saved } = (await searchParams) as { error?: string; saved?: string };
  if (!isId(id)) notFound();
  const [dest] = await db.select().from(destinations).where(eq(destinations.id, id));
  if (!dest) notFound();
  const sources = await db
    .select()
    .from(sourceReferences)
    .where(eq(sourceReferences.destinationId, id))
    .orderBy(desc(sourceReferences.checkedOn));
  // Which trips use this place, and which stop number it is on each (stops are numbered by position).
  const onTrips = await db.execute<{ id: string; title: string; trip_date: string | null; stop_id: string; stop: number }>(sql`
    select t.id, t.title, t.trip_date::text as trip_date, s.id as stop_id, s.stop::int as stop
    from (select id, trip_id, destination_id, row_number() over (partition by trip_id order by position) as stop
          from trip_stops) s
    join ${trips} t on t.id = s.trip_id
    where s.destination_id = ${id}
    order by t.trip_date desc nulls first, t.created_at desc, s.stop`);
  const [visitPhotos, ready] = await Promise.all([stopPhotos(onTrips.map((t) => t.stop_id)), storageReady()]);
  const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in the laptop's time zone

  return (
    <>
      <Band title={<>{dest.name}{dest.isPrivate && <PrivateTag />}</>} current="destinations">
        {dest.town && <span>{dest.town}</span>}
        <span>{onTrips.length === 0 ? "Not on a trip yet" : `On ${onTrips.length} ${onTrips.length === 1 ? "trip" : "trips"}`}</span>
      </Band>
      <main className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-8 sm:px-10 lg:grid-cols-[1fr_380px]">
        <div className="flex min-w-0 flex-col gap-8">
          <Notes error={error} saved={saved} />

          <section aria-labelledby="on-trips" className="flex flex-col gap-3">
            <h2 id="on-trips" className={h2}>On these trips</h2>
            {onTrips.length === 0 ? (
              <p className="text-muted">Not on a trip yet. Open a trip and add this place as a stop.</p>
            ) : (
              <ul className="border-t border-rule">
                {onTrips.map((t) => {
                  const mine = visitPhotos.filter((p) => p.stopId === t.stop_id);
                  return (
                  <li key={t.stop_id} className="border-b border-rule">
                    <Link href={`/trips/${t.id}`} className="group flex items-center gap-3 py-3 hover:bg-white sm:px-3">
                      <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-route text-sm font-bold text-white tabular-nums">{t.stop}</span>
                      <span className="flex-1 font-extrabold group-hover:underline">{t.title}</span>
                      <span className="text-sm text-muted tabular-nums">
                        <span className="sr-only">Stop {t.stop} · </span>{formatDay(t.trip_date)}
                      </span>
                    </Link>
                    <div className="flex flex-col gap-2 pb-3 pl-11 sm:pl-14">
                      {mine.length > 0 && (
                        <ul aria-label={`Photos from ${t.title}`} className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                          {mine.slice(0, 6).map((p) => <li key={p.id} className="min-w-0"><PhotoLink photo={p} ready={ready} /></li>)}
                        </ul>
                      )}
                      <Link href={`/trips/${t.id}/timeline#stop-${t.stop_id}`} className={`${link} inline-flex min-h-11 items-center self-start text-sm`}>
                        {mine.length > 6 ? `All ${mine.length} photos on the timeline` : "See it on the timeline"}
                      </Link>
                    </div>
                  </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="sources" className="flex flex-col gap-3">
            <h2 id="sources" className={h2}>Sources</h2>
            {sources.length === 0 ? (
              <p className="text-muted">No sources yet. Add a link where you checked hours, rules or directions.</p>
            ) : (
              <ul className="border-t border-rule">
                {sources.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-start gap-3 border-b border-rule py-3">
                    <div className="min-w-0 flex-1">
                      <SourceLink url={s.url} />
                      {s.note && <p className="max-w-[70ch]">{s.note}</p>}
                      <p className="text-sm text-muted tabular-nums">Checked {formatDay(s.checkedOn)}</p>
                    </div>
                    <form action={deleteSource}>
                      <input type="hidden" name="destinationId" value={dest.id} />
                      <input type="hidden" name="sourceId" value={s.id} />
                      <button type="submit" className={button}><Icon name="remove" className="size-4" /> Remove</button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            <form action={addSource} className={`${panel} flex flex-col gap-4`}>
              <h3 className="font-extrabold">Add a source</h3>
              <input type="hidden" name="destinationId" value={dest.id} />
              <label className={label}>Link<input name="url" type="url" required placeholder="https://www.nps.gov/cuva/" className={input} /></label>
              <label className={label}>What it says (optional)<input name="note" maxLength={1000} placeholder="Open dawn to dusk" className={input} /></label>
              <label className={label}>Date you checked it<input name="checkedOn" type="date" required defaultValue={today} className={input} /></label>
              <button type="submit" className={`${primary} self-start`}>Add source</button>
            </form>
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <KeepForm action={updateDestination} className={`${panel} flex flex-col gap-4`}>
            <h2 className={h2}>Destination details</h2>
            <input type="hidden" name="destinationId" value={dest.id} />
            <DestinationFields d={dest} />
            <label className={label}>Research (optional)<textarea name="research" rows={8} maxLength={20000} placeholder="History, hours, what to look for" defaultValue={dest.research ?? ""} className={input} /></label>
            <button type="submit" className={primary}>Save destination</button>
          </KeepForm>
          <DeleteForm action={deleteDestination} hidden={{ destinationId: dest.id }} what="destination" />
        </aside>
      </main>
    </>
  );
}
