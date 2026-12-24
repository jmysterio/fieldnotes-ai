import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotoLink } from "@/app/photo";
import { Band, h2, Icon, link, Notes, primary } from "@/app/ui";
import { requireOwner } from "@/lib/auth";
import { formatDay } from "@/lib/dates";
import { db } from "@/lib/db";
import { trips } from "@/lib/db/schema";
import { isId } from "@/lib/form";
import { storageReady } from "@/lib/photos";
import { sharedPhotos } from "@/lib/photos/share";
import { TickAll } from "../photo-controls";

/** Shows exactly which photos go in the ZIP, and their names in it, before it's made. */
export default async function DownloadPage({ params, searchParams }: PageProps<"/trips/[id]/download">) {
  await requireOwner();
  const { id } = await params;
  const { error } = (await searchParams) as { error?: string };
  if (!isId(id)) notFound();
  const [trip] = await db.select({ title: trips.title, tripDate: trips.tripDate }).from(trips).where(eq(trips.id, id));
  if (!trip) notFound();
  const [{ list, leftOut }, ready] = await Promise.all([sharedPhotos(id), storageReady()]);

  return (
    <>
      <Band title={trip.title}>
        <span>{formatDay(trip.tripDate, "No date yet")}</span>
        <span>Download photos</span>
      </Band>
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-5 py-8 sm:px-10">
        <Notes error={error} />
        <Link href={`/trips/${id}`} className={`${link} inline-flex min-h-11 items-center self-start`}>Back to the trip</Link>
        <div>
          <h2 className={h2}>Pick photos for a post</h2>
          <p className="mt-1">You get one ZIP file, with no location or camera data in it. The app can&apos;t see what&apos;s in a picture, so check for house numbers and plates yourself.</p>
          {leftOut > 0 && <p className="mt-1 text-muted">{leftOut} {leftOut === 1 ? "photo" : "photos"} at a private place left out.</p>}
        </div>
        {!ready ? (
          <p className="border-2 border-band bg-white p-4 font-semibold">The photo folder can&apos;t be reached. Plug the drive in, then refresh.</p>
        ) : list.length === 0 ? (
          <p className="text-muted">No photos to download yet.</p>
        ) : (
          <form method="post" action={`/api/trips/${id}/zip`} className="flex flex-col gap-4">
            <TickAll />
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {list.map((p) => (
                <li key={p.id} className="flex min-w-0 flex-col border border-rule bg-white">
                  <PhotoLink photo={p} ready />
                  <label className="flex min-h-11 items-start gap-2 p-2 text-sm">
                    <input type="checkbox" name="photo" value={p.id} defaultChecked={p.favorite} className="mt-0.5 size-4 shrink-0 accent-band" />
                    <span className="min-w-0">
                      <span className="block font-semibold break-words">{p.label}</span>
                      <span className="block break-words text-muted">{p.file}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <button type="submit" className={`${primary} self-start`}><Icon name="download" className="size-4" /> Download ticked photos</button>
          </form>
        )}
      </main>
    </>
  );
}
