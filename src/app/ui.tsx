// Shared pieces for the pages, in the Valley Park Brochure style (see .impeccable/surfaces/).
import { randomUUID } from "node:crypto";
import Link from "next/link";
import type { ReactNode } from "react";
import { SavedToast } from "@/app/saved-toast";
import type { destinations } from "@/lib/db/schema";
import { formatDay } from "@/lib/dates";
import { CHECKED_ON, EXPORT_SPECS } from "@/lib/export-specs";

export const input =
  "w-full border border-band bg-white px-3 py-2.5 text-base placeholder:text-[#77716a] hover:border-water";
export const button =
  "inline-flex min-h-11 items-center justify-center gap-1.5 border border-band bg-white px-3 font-semibold hover:bg-paper disabled:cursor-not-allowed disabled:border-rule disabled:text-muted disabled:hover:bg-white";
export const primary =
  "inline-flex min-h-11 items-center justify-center gap-1.5 bg-band px-5 font-bold text-white hover:bg-[#333]";
export const label = "flex flex-col gap-1.5 text-sm font-semibold";
export const panel = "border border-rule bg-white p-5";
export const h2 = "text-lg font-extrabold";
export const link = "font-semibold text-water underline";

/** The brochure's black title band, with the page title and the app menu. */
export function Band({ title, current, children }: { title: ReactNode; current?: "trips" | "destinations" | "board"; children?: ReactNode }) {
  const navLink = (href: string, name: string, here: boolean) => (
    <Link
      href={href}
      aria-current={here ? "page" : undefined}
      className={`pb-1 font-bold ${here ? "border-b-[3px] border-white" : "text-white/75 hover:text-white"}`}
    >
      {name}
    </Link>
  );
  return (
    <>
      <header className="bg-band text-white">
        <div className="mx-auto flex max-w-7xl flex-col-reverse gap-6 px-5 pt-5 pb-5 sm:px-10 lg:min-h-[120px] lg:flex-row lg:items-end lg:justify-between">
          <h1 className="text-3xl leading-[1.05] font-extrabold tracking-tight text-balance sm:text-5xl">{title}</h1>
          <nav aria-label="Main" className="flex items-center gap-5 whitespace-nowrap sm:gap-6">
            <span className="mr-auto hidden text-sm font-bold tracking-wide text-white/75 sm:inline lg:hidden">XR Fieldbook</span>
            {navLink("/", "Trips", current === "trips")}
            {navLink("/destinations", "Destinations", current === "destinations")}
            {navLink("/board", "Board", current === "board")}
          </nav>
        </div>
      </header>
      {children && (
        <div className="border-b border-rule">
          <p className="mx-auto flex max-w-7xl flex-wrap gap-x-6 gap-y-1 px-5 py-3 font-medium text-muted sm:px-10">{children}</p>
        </div>
      )}
    </>
  );
}

/** Line icons, one stroke weight, so controls never rely on text glyphs. */
const PATHS = {
  up: "M12 19V5M5 12l7-7 7 7",
  down: "M12 5v14M19 12l-7 7-7-7",
  check: "M5 12.5l4.5 4.5L19 7",
  remove: "M6 6l12 12M18 6L6 18",
  external: "M14 5h5v5M19 5l-8 8M17 14v5H5V7h5",
  alert: "M12 4l9 16H3L12 4zM12 10v4M12 17v.5",
  chevron: "M9 6l6 6-6 6",
  plus: "M12 5v14M5 12h14",
  star: "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9L12 3.5z",
  download: "M12 4v11M7 10l5 5 5-5M5 20h14",
} as const;
export function Icon({ name, className = "size-5" }: { name: keyof typeof PATHS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="square" aria-hidden="true" className={className}>
      <path d={PATHS[name]} />
    </svg>
  );
}

export function PrivateTag() {
  return <span className="ml-2 inline-block border border-band px-1.5 align-middle text-xs font-bold tracking-wide uppercase">Private</span>;
}

const MESSAGES: Record<string, string> = {
  title: "Give the trip a name (up to 200 characters).",
  tripDate: "Pick a real date, or leave it empty.",
  notes: "Notes can be up to 5,000 characters.",
  routeUrl: "Paste the full route link, starting with https:// (up to 2,000 characters), or leave it empty.",
  rideReport: "A ride report can be up to 20,000 characters.",
  research: "Research can be up to 20,000 characters.",
  homeRoute: "That route link names a private place or something on your home list, so nothing was saved. Start the route somewhere public, then share it again.",
  homeText: "Something in that form is on your home list, so nothing was saved. Take it out and save again.",
  exportBlocked: "The download stopped here. Something on this page names a private place or is on your home list. Take it out, then download again.",
  photo: "Tick at least one photo first.",
  nothingToWrite: "There's nothing to write from yet. Add a ride report or research first.",
  promptChanged: "The trip changed after you opened this page, so nothing was saved or sent. Copy the new prompt, or press the button again if the answer still fits.",
  answer: "That answer can't be read, so no drafts were saved. It should start with { and end with }. Ask the AI for only the JSON.",
  draftText: "That text names a private place or something on your home list, so nothing was saved. Take it out and try again.",
  draftId: "That draft wasn't found. Refresh and try again.",
  text: "A draft needs some text, up to 11,000 characters.",
  aiOff: "AI is off, so nothing was sent.",
  aiCap: "That could go over your monthly AI cap, so nothing was sent.",
  aiRepeat: "That request was already sent once, so it wasn't sent again.",
  aiFailed: "The AI service didn't answer, so there are no new drafts. Copy and paste still works.",
  itemId: "That item wasn't found. Refresh and try again.",
  label: "Give the item a name, up to 200 characters.",
  postUrl: "That link wasn't saved. It has to start with https://.",
  fileLocation: "That file location is too long. Keep it under 500 characters.",
  minutes: "Enter whole minutes, like 60 or -60.",
  photoFiles: "Some photo files can't be read, so nothing was downloaded. Check that the drive is plugged in, then try again.",
  privatePhotos: "That private stop still has photos. Without the stop, they'd be included in downloads. Delete them or give them another label first.",
  noPhotos: "Tick at least one photo first.",
  zipTooBig: "Those photos are over 4 GB together, which is too much for one ZIP. Pick fewer.",
  storage: "The photo folder can't be reached, so nothing was deleted. Check that the drive is plugged in, then try again.",
  confirm: "Tick the box to confirm the delete.",
  destinationId: "Pick a destination from the list.",
  tripId: "That trip wasn't found. Go back and try again.",
  stopId: "That stop wasn't found. Refresh and try again.",
  sourceId: "That source wasn't found. Refresh and try again.",
  shot: "Describe the shot in up to 200 characters.",
  shotId: "That shot wasn't found. Refresh and try again.",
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
  tripCompleted: "Marked completed",
  tripPlanned: "Marked planned",
  tripDeleted: "Trip deleted",
  stopAdded: "Stop added",
  stopMoved: "Stop moved",
  stopRemoved: "Stop removed",
  shotAdded: "Shot added",
  shotDone: "Shot ticked off",
  shotUndone: "Shot back on the list",
  shotRemoved: "Shot removed",
  photosLabeled: "Photos labeled",
  photosClock: "Photo times fixed",
  photosDeleted: "Photos deleted",
  cardMoved: "Card moved",
  itemSaved: "Checklist saved",
  itemAdded: "Item added",
  itemRemoved: "Item removed",
  draftsAdded: "Two drafts added",
  draftSaved: "Your version is saved",
  aiOn: "AI is on",
  aiOff: "AI is off",
  photoFavorite: "Added to favorites",
  photoUnfavorite: "Removed from favorites",
  destinationCreated: "Destination saved",
  destinationSaved: "Destination saved",
  destinationDeleted: "Destination deleted",
  sourceAdded: "Source added",
  sourceRemoved: "Source removed",
};

/** The page's ?error= and ?saved= notes: a red message that stays, or a green one that fades. */
export function Notes({ error, saved }: { error?: string; saved?: string }) {
  if (error && Object.hasOwn(MESSAGES, error)) {
    return (
      <p role="alert" className="flex items-start gap-3 border-2 border-band bg-white p-4 font-semibold">
        <Icon name="alert" className="mt-0.5 size-5 shrink-0" />
        {MESSAGES[error]}
      </p>
    );
  }
  // a fresh key per render, so saving the same thing twice shows the note again
  if (saved && Object.hasOwn(SAVED, saved)) {
    return <SavedToast key={randomUUID()} message={SAVED[saved]} icon={<Icon name="check" />} />;
  }
  return null;
}

export function DeleteForm({ action, hidden, what }: { action: (f: FormData) => Promise<void>; hidden: Record<string, string>; what: string }) {
  return (
    <form action={action} className="flex flex-wrap items-center gap-4 border-t border-rule pt-5">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <label className="flex items-center gap-2 text-sm font-medium">
        <input type="checkbox" name="confirm" className="size-4 accent-band" /> Yes, delete this {what}
      </label>
      <button type="submit" className={`${button} hover:bg-band hover:text-white`}>
        Delete {what}
      </button>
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
        <label className={label}>Latitude (optional)<input name="latitude" inputMode="decimal" defaultValue={d.latitude ?? ""} className={`${input} tabular-nums`} /></label>
        <label className={label}>Longitude (optional)<input name="longitude" inputMode="decimal" defaultValue={d.longitude ?? ""} className={`${input} tabular-nums`} /></label>
      </div>
      <label className={label}>Notes (optional)<textarea name="notes" rows={3} maxLength={5000} defaultValue={d.notes} className={input} /></label>
      <label className="flex items-start gap-2.5 text-sm">
        <input type="checkbox" name="isPrivate" defaultChecked={d.isPrivate} className="mt-0.5 size-4 accent-band" />
        <span>Private place (like a friend&apos;s house). Left out of downloads, AI and maps. Don&apos;t save your own home here.</span>
      </label>
    </>
  );
}

/** A link shown as host and path, breaking only after slashes; the full URL stays in href. */
export function SourceLink({ url }: { url: string }) {
  const shown = url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  const parts = shown.split("/");
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={`${link} break-words`}>
      {parts.map((p, i) => (
        <span key={i}>{p}{i < parts.length - 1 && <>/<wbr /></>}</span>
      ))}
    </a>
  );
}

/** What to export for each platform, so editing on the laptop targets the right size from the start. */
export function ExportSpecs() {
  return (
    <section aria-labelledby="export-specs" className={`${panel} scroll-mt-4`}>
      <h2 id="export-specs" className={h2}>Export specs</h2>
      <p className="mt-1 text-sm text-muted">From each platform&apos;s help pages, checked {formatDay(CHECKED_ON)}.</p>
      {EXPORT_SPECS.map((p) => (
        <div key={p.name} className="mt-4 border-t border-rule pt-3">
          <h3 className="font-extrabold">{p.name}</h3>
          <dl className="mt-1 text-sm">
            {p.specs.map((s) => (
              <div key={s.what} className="grid grid-cols-[6.5rem_1fr] gap-2 py-1">
                <dt className="font-semibold">{s.what}</dt>
                <dd className="tabular-nums">
                  {s.value}{" "}
                  <a href={s.source} target="_blank" rel="noopener noreferrer" className="inline-flex text-water" aria-label={`${p.name} source for ${s.what}`}>
                    <Icon name="external" className="size-3.5" />
                  </a>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </section>
  );
}
