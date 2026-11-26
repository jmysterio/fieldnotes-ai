// Shared bits for the pages. Plain styling for now; the real look comes in Milestone 3b.
import { randomUUID } from "node:crypto";
import Link from "next/link";
import { SavedToast } from "@/app/saved-toast";
import type { destinations } from "@/lib/db/schema";

export const input = "w-full rounded border border-zinc-400 px-3 py-2 text-base";
export const button = "rounded border border-zinc-400 px-3 py-2";
export const primary = "rounded bg-zinc-900 px-3 py-2 text-white";
export const label = "flex flex-col gap-1 text-sm";

const MESSAGES: Record<string, string> = {
  title: "Give the trip a name (up to 200 characters).",
  tripDate: "Pick a real date, or leave it empty.",
  notes: "Notes can be up to 5,000 characters.",
  confirm: "Tick the box to confirm the delete.",
  destinationId: "Pick a destination from the list.",
  tripId: "That trip wasn't found. Go back and try again.",
  stopId: "That stop wasn't found. Refresh and try again.",
  sourceId: "That source wasn't found. Refresh and try again.",
  name: "Give the destination a name (up to 200 characters).",
  town: "Town can be up to 200 characters.",
  latitude: "Latitude must be a number from -90 to 90.",
  longitude: "Enter both latitude and longitude, or neither. Longitude goes from -180 to 180.",
  inUse: "This destination is a stop on a trip. Remove it from those trips first.",
  url: "Enter a full link that starts with http:// or https://.",
  note: "Source notes can be up to 1,000 characters.",
  checkedOn: "Enter the date you checked this source.",
};

const SAVED: Record<string, string> = {
  tripCreated: "Trip created",
  tripSaved: "Trip saved",
  tripDeleted: "Trip deleted",
  stopAdded: "Stop added",
  stopMoved: "Stop moved",
  stopRemoved: "Stop removed",
  destinationCreated: "Destination saved",
  destinationSaved: "Destination saved",
  destinationDeleted: "Destination deleted",
  sourceAdded: "Source added",
  sourceRemoved: "Source removed",
};

/** The page's ?error= and ?saved= notes: a red message that stays, or a green one that fades. */
export function Notes({ error, saved }: { error?: string; saved?: string }) {
  if (error && Object.hasOwn(MESSAGES, error)) {
    return <p role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{MESSAGES[error]}</p>;
  }
  // a fresh key per render, so saving the same thing twice shows the note again
  if (saved && Object.hasOwn(SAVED, saved)) return <SavedToast key={randomUUID()} message={SAVED[saved]} />;
  return null;
}

export function Nav({ current }: { current: "trips" | "destinations" }) {
  const link = (href: string, name: string, here: boolean) => (
    <Link href={href} aria-current={here ? "page" : undefined} className={here ? "font-semibold" : "underline"}>{name}</Link>
  );
  return (
    <nav className="flex gap-4 border-b border-zinc-300 pb-3">
      {link("/", "Trips", current === "trips")}
      {link("/destinations", "Destinations", current === "destinations")}
    </nav>
  );
}

export function DeleteForm({ action, hidden, what }: { action: (f: FormData) => Promise<void>; hidden: Record<string, string>; what: string }) {
  return (
    <form action={action} className="flex flex-wrap items-center gap-3 border-t border-zinc-300 pt-4">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="confirm" /> Yes, delete this {what}
      </label>
      <button type="submit" className="rounded border border-red-400 px-3 py-2 text-red-800">Delete {what}</button>
    </form>
  );
}

type Values = Partial<Pick<typeof destinations.$inferSelect, "name" | "town" | "latitude" | "longitude" | "isPrivate" | "notes">>;

export function DestinationFields({ d = {} }: { d?: Values }) {
  return (
    <>
      <label className={label}>Name<input name="name" required maxLength={200} defaultValue={d.name} className={input} /></label>
      <label className={label}>Town (optional)<input name="town" maxLength={200} defaultValue={d.town} className={input} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className={label}>Latitude (optional)<input name="latitude" inputMode="decimal" defaultValue={d.latitude ?? ""} className={input} /></label>
        <label className={label}>Longitude (optional)<input name="longitude" inputMode="decimal" defaultValue={d.longitude ?? ""} className={input} /></label>
      </div>
      <label className={label}>Notes (optional)<textarea name="notes" rows={3} maxLength={5000} defaultValue={d.notes} className={input} /></label>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="isPrivate" defaultChecked={d.isPrivate} className="mt-1" />
        <span>Private place (like home). Left out of anything you export to post. AI can still use it.</span>
      </label>
    </>
  );
}
