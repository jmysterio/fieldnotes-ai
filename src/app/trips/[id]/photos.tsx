import { deletePhotos, labelPhotos, setPhotoClock } from "@/app/actions";
import { button, h2, input, label } from "@/app/ui";
import { limitBytes, storageReady, tripPhotos, usedBytes } from "@/lib/photos";
import { AddPhotos, TickAll } from "./photo-controls";

const size = (bytes: number) =>
  bytes < 1024 ** 3 ? `${Math.ceil(bytes / 1024 ** 2)} MB` : `${(bytes / 1024 ** 3).toLocaleString("en-US", { maximumFractionDigits: 1 })} GB`;

/** The trip's photos, with one form that labels, re-times or deletes the ticked ones. */
export async function TripPhotos({ tripId, stops }: { tripId: string; stops: { id: string; label: string }[] }) {
  const [list, used, ready] = await Promise.all([tripPhotos(tripId), usedBytes(), storageReady()]);
  const limit = limitBytes();
  const labelOf = (stopId: string | null) => stops.find((s) => s.id === stopId)?.label ?? "Between stops";

  return (
    <section id="photos" aria-labelledby="photos-title" className="flex scroll-mt-4 flex-col gap-4 border-t border-rule pt-6">
      <div>
        <h2 id="photos-title" className={h2}>Photos</h2>
        <p className="mt-1 text-sm text-muted">
          Only small copies are kept, with location data removed. Keep your originals. Using {size(used)} of {size(limit)}.
        </p>
      </div>
      {!ready && (
        <p className="border-2 border-band bg-white p-4 font-semibold">
          The photo folder can&apos;t be reached. Plug the drive in, or check PHOTO_DATA_DIR. The rest of the trip still works.
        </p>
      )}
      {used > limit * 0.9 && <p className="border-2 border-band bg-white p-4 font-semibold">Photo storage is almost full. Nothing gets deleted on its own.</p>}
      {ready && <AddPhotos tripId={tripId} />}

      {list.length > 0 && (
        <form className="flex flex-col gap-4">
          <input type="hidden" name="tripId" value={tripId} />
          {/* pressing Enter in a box uses a form's first button, so the first one does nothing */}
          <button type="submit" disabled className="hidden" />
          <TickAll />
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {list.map((p) => (
              <li key={p.id} className="flex min-w-0 flex-col border border-rule bg-white">
                {ready ? (
                  <a href={`/api/photos/${p.id}/display`} target="_blank" rel="noopener" aria-label={`Open ${p.name}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- already small, and next/image can't send the login cookie */}
                    <img src={`/api/photos/${p.id}/thumb`} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                  </a>
                ) : (
                  <span className="flex aspect-square items-center justify-center p-3 text-center text-sm text-muted">Photo unavailable</span>
                )}
                <label className="flex min-h-11 items-start gap-2 p-2 text-sm">
                  <input type="checkbox" name="photo" value={p.id} className="mt-0.5 size-4 shrink-0 accent-band" />
                  <span className="min-w-0">
                    <span className="block font-semibold break-words">{p.name}</span>
                    <span className="block">{labelOf(p.stopId)}</span>
                    <span className="block text-muted tabular-nums">
                      {p.takenAt ?? "No time from the camera"}
                      {p.takenAt && p.offset !== 0 && ` (${p.offset > 0 ? "+" : ""}${p.offset} min)`}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-end gap-3">
            <label className={`${label} min-w-56 flex-1`}>
              Label ticked photos as
              <select name="stopId" className={input} defaultValue="">
                <option value="">Between stops</option>
                {stops.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            </label>
            <button type="submit" formAction={labelPhotos} className={button}>Label photos</button>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <label className={`${label} min-w-56 flex-1`}>
              Camera clock fix, in minutes (60 adds an hour, 0 removes the fix)
              <input name="minutes" type="number" step={1} className={input} />
            </label>
            <button type="submit" formAction={setPhotoClock} className={button}>Fix times</button>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex min-h-11 items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="confirm" className="size-4 accent-band" /> Yes, delete the ticked photos from this app
            </label>
            <button type="submit" formAction={deletePhotos} className={`${button} hover:bg-band hover:text-white`}>Delete photos</button>
          </div>
        </form>
      )}
    </section>
  );
}
