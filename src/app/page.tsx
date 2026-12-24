import { asc, desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { createTrip } from "@/app/actions";
import { Band, button, h2, Icon, input, label, Notes, panel, primary } from "@/app/ui";
import { requireOwner } from "@/lib/auth";
import { formatDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { destinations, trips, tripStops } from "@/lib/db/schema";
import { backupNote } from "@/lib/backups";
import { tripCovers } from "@/lib/photos";

export default async function Home({ searchParams }: PageProps<"/">) {
  await requireOwner();
  const { error, saved } = (await searchParams) as { error?: string; saved?: string };
  const list = await db
    .select()
    .from(trips)
    .orderBy(sql`${trips.tripDate} desc nulls first`, desc(trips.createdAt));
  const stops = await db
    .select({ tripId: tripStops.tripId, name: destinations.name })
    .from(tripStops)
    .innerJoin(destinations, eq(destinations.id, tripStops.destinationId))
    .orderBy(asc(tripStops.position));
  const [covers, backup] = await Promise.all([tripCovers(), backupNote()]);
  const stopNames = (tripId: string) => stops.filter((s) => s.tripId === tripId).map((s) => s.name);

  return (
    <>
      <Band title="Trips" current="trips">
        <span>{list.length} {list.length === 1 ? "trip" : "trips"}</span>
      </Band>
      <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-10">
        <div className="flex max-w-4xl flex-col gap-6">
          <Notes error={error} saved={saved} />

          {/* open after a rejected save (or with no trips yet), so the form is right there */}
          <details open={!!error || list.length === 0}>
            <summary className={`${button} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
              <Icon name="plus" className="size-4" /> New trip
            </summary>
            <form action={createTrip} className={`${panel} mt-3 flex max-w-xl flex-col gap-4`}>
              <label className={label}>Name<input name="title" required maxLength={200} placeholder="Cuyahoga Valley loop" className={input} /></label>
              <label className={label}>Date (optional)<input name="tripDate" type="date" className={input} /></label>
              <button type="submit" className={primary}>Create trip</button>
            </form>
          </details>

          {list.length === 0 ? (
            <p className="text-muted">No trips yet. Create your first one above.</p>
          ) : (
            <ul className="border-t border-rule">
              {list.map((t) => {
                const names = stopNames(t.id);
                const cover = covers.get(t.id);
                return (
                  <li key={t.id} className="border-b border-rule">
                    <Link href={`/trips/${t.id}`} className="group flex items-start gap-4 py-4 hover:bg-white sm:px-3">
                      {/* eslint-disable-next-line @next/next/no-img-element -- already small, and next/image can't send the login cookie */}
                      {cover && <img src={`/api/photos/${cover}/thumb`} alt="" width={72} height={72} loading="lazy" className="size-18 shrink-0 object-cover" />}
                      <span className="flex min-w-0 flex-1 flex-col gap-2">
                      <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <span className="text-xl font-extrabold group-hover:underline">{t.title}</span>
                        <span className="font-medium text-muted tabular-nums">{formatDay(t.tripDate)}</span>
                      </span>
                      {names.length === 0 ? (
                        <span className="text-sm text-muted">No stops yet</span>
                      ) : (
                        <ol aria-label="Stops" className="flex flex-col gap-1 text-sm sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
                          {names.map((n, i) => (
                            <li key={i} className="flex items-center gap-2">
                              <span className="flex size-6 items-center justify-center rounded-full bg-route text-xs font-bold text-white">{i + 1}</span>
                              <span className="font-medium">{n}</span>
                              {i < names.length - 1 && <span aria-hidden="true" className="hidden h-0.5 w-4 bg-route sm:block" />}
                            </li>
                          ))}
                        </ol>
                      )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}

          <section aria-labelledby="your-data" className="mt-6">
            <h2 id="your-data" className={h2}>Your data</h2>
            <p className="mt-1 text-sm text-muted">One file with your trips, stops, ride reports, shot lists, checklists, drafts, photo details, destinations and sources. Private places, their photos and route links are left out.</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <a href="/api/export" className={button}>
                <Icon name="download" className="size-4" /> Download my data
              </a>
              <a href="/api/export?photos=1" className={button}>
                <Icon name="download" className="size-4" /> Data and photos
              </a>
            </div>
            <p className={`mt-4 text-sm ${backup.late ? "font-semibold" : "text-muted"}`}>{backup.text}</p>
          </section>
        </div>
      </main>
    </>
  );
}
