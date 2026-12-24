"use server";
// Server actions: each export is reachable by any POST, not only our forms,
// so every one goes through act(), which checks the login before touching the database.
import { and, asc, desc, eq, gt, inArray, lt, max, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEFAULT_ITEMS } from "@/lib/board";
import { draftFromApi, draftFromPaste } from "@/lib/drafts";
import { anthropicProvider, apiConfig } from "@/lib/drafts/anthropic";
import { pieceOf, type Piece } from "@/lib/drafts/pieces";
import { aiDraftEdits, aiDrafts, boardStage, checklistItems, destinations, itemKind, itemState, photoCorrections, photos, settings, shots, sourceReferences, trips, tripStops, tripWorkflow } from "@/lib/db/schema";
import { checked, day, httpsUrl, httpUrl, id, InvalidInput, isId, number, text } from "@/lib/form";
import { assertNoHomeData, assertNoHomeTerms, HomeDataError } from "@/lib/home-guard";
import { deleteCopies, photoDir, StorageUnavailable } from "@/lib/photos/files";

/** `saved` names the confirmation the next page shows (see SAVED in ui.tsx). */
async function act(back: string, saved: string, work: () => Promise<string | void>) {
  await requireOwner();
  let to: string | void;
  try {
    to = await work();
  } catch (e) {
    // shortcut: a plain form loses what was typed here; the form's own required/maxLength catch most mistakes first. Use KeepForm where retyping would hurt.
    if (e instanceof InvalidInput) redirect(`${back}?error=${e.field}`);
    if (e instanceof HomeDataError) redirect(`${back}?error=${e.context}`);
    if (e instanceof StorageUnavailable) redirect(`${back}?error=storage`);
    throw e;
  }
  const [path, hash] = (to ?? back).split("#"); // a #stop-… lands the phone back on that stop, not the top
  revalidatePath(path); // without it, a second save within a moment can land on the old screen
  redirect(`${path}?saved=${saved}${hash ? `#${hash}` : ""}`);
}

/** Where to send the owner back to; falls back to a list page if the id in the form is junk. */
const pageOf = (kind: "trips" | "destinations", form: FormData, field: string) => {
  const v = form.get(field);
  return isId(v) ? `/${kind}/${v}` : kind === "trips" ? "/" : "/destinations";
};

/** The trip page, scrolled to the stop named in the form (when it's a real id). */
const stopOf = (form: FormData) => {
  const stopId = form.get("stopId");
  return `${pageOf("trips", form, "tripId")}${isId(stopId) ? `#stop-${stopId}` : ""}`;
};

async function tripFields(form: FormData) {
  const fields = {
    title: text(form, "title", { required: true }),
    tripDate: day(form, "tripDate"),
    notes: text(form, "notes", { max: 5000 }),
    rideReport: text(form, "rideReport", { max: 20000 }) || null,
    routeUrl: text(form, "routeUrl", { max: 2000 }) && httpUrl(form, "routeUrl"), // optional, but only http(s) when set
  };
  await assertNoHomeData(fields.routeUrl, "homeRoute");
  assertNoHomeTerms([fields.title, fields.notes, fields.rideReport ?? ""].join("\n"), "homeText");
  return fields;
}

const destinationFields = (form: FormData) => {
  const latitude = number(form, "latitude", -90, 90);
  const longitude = number(form, "longitude", -180, 180);
  if ((latitude === null) !== (longitude === null)) throw new InvalidInput("longitude");
  const fields = {
    name: text(form, "name", { required: true }),
    town: text(form, "town"),
    latitude,
    longitude,
    isPrivate: checked(form, "isPrivate"),
    notes: text(form, "notes", { max: 5000 }),
    research: text(form, "research", { max: 20000 }) || null,
  };
  assertNoHomeTerms([fields.name, fields.town, fields.notes, fields.research ?? ""].join("\n"), "homeText");
  return fields;
};

const confirmed = (form: FormData) => {
  if (!checked(form, "confirm")) throw new InvalidInput("confirm");
};

// ---- Trips ----

export async function createTrip(form: FormData) {
  await act("/", "tripCreated", async () => {
    const [trip] = await db.insert(trips).values(await tripFields(form)).returning({ id: trips.id });
    return `/trips/${trip.id}`;
  });
}

export async function updateTrip(form: FormData) {
  await act(pageOf("trips", form, "tripId"), "tripSaved", async () => {
    const tripId = id(form, "tripId");
    await db.update(trips).set(await tripFields(form)).where(eq(trips.id, tripId));
  });
}

/** Sets the status the button showed rather than flipping it, so a double tap can't undo itself. */
export async function setTripCompleted(form: FormData) {
  const completed = checked(form, "completed");
  await act(pageOf("trips", form, "tripId"), completed ? "tripCompleted" : "tripPlanned", async () => {
    const tripId = id(form, "tripId");
    await db.transaction(async (tx) => {
      const [trip] = await tx
        .update(trips)
        .set(
          completed
            ? { status: "completed", boardStage: sql`coalesce(${trips.boardStage}, 'completed')` } // keeps a later stage
            : { status: "planned" },
        )
        .where(eq(trips.id, tripId))
        .returning({ id: trips.id });
      if (trip && completed) await makeChecklist(tx, tripId);
    });
  });
}

// ---- Board and checklists ----

/** Makes a trip's checklist once. The workflow row records that, so removed items never come back. */
async function makeChecklist(tx: Pick<typeof db, "insert">, tripId: string) {
  const [first] = await tx.insert(tripWorkflow).values({ tripId }).onConflictDoNothing().returning();
  if (first) await tx.insert(checklistItems).values(DEFAULT_ITEMS.map((item, i) => ({ ...item, tripId, position: i + 1 })));
}

const oneOf = <T extends string>(form: FormData, name: string, allowed: readonly T[]): T => {
  const v = allowed.find((a) => a === form.get(name));
  if (!v) throw new InvalidInput(name);
  return v;
};
const checklistOf = (form: FormData) => (isId(form.get("tripId")) ? `${pageOf("trips", form, "tripId")}/checklist` : "/board");
/** The item named in the form, only if it's on the trip in the form. */
const itemOf = (form: FormData) => and(eq(checklistItems.id, id(form, "itemId")), eq(checklistItems.tripId, id(form, "tripId")));

/** Puts a card where the owner says and ticks nothing. An empty stage hands it back to the checklist. */
export async function moveCard(form: FormData) {
  await act("/board", "cardMoved", async () => {
    const tripId = id(form, "tripId");
    const manualStage = form.get("stage") ? oneOf(form, "stage", boardStage.enumValues) : null;
    if ((await db.$count(trips, and(eq(trips.id, tripId), eq(trips.status, "completed")))) === 0) throw new InvalidInput("tripId");
    await db.transaction(async (tx) => {
      await makeChecklist(tx, tripId); // for a trip completed before checklists existed
      await tx.update(tripWorkflow).set({ manualStage }).where(eq(tripWorkflow.tripId, tripId));
    });
  });
}

export async function setItemState(form: FormData) {
  await act(checklistOf(form), "itemSaved", async () => {
    await db.update(checklistItems).set({ state: oneOf(form, "state", itemState.enumValues) }).where(itemOf(form));
    return `${checklistOf(form)}#item-${id(form, "itemId")}`;
  });
}

/** Saves whichever of the two boxes the form had: edits have no link. */
export async function saveItemDetails(form: FormData) {
  await act(checklistOf(form), "itemSaved", async () => {
    const details = {
      ...(form.has("fileLocation") && { fileLocation: text(form, "fileLocation", { max: 500 }) }),
      ...(form.has("postUrl") && { postUrl: httpsUrl(form, "postUrl") }),
    };
    assertNoHomeTerms(Object.values(details).join("\n"), "homeText");
    if (Object.keys(details).length) await db.update(checklistItems).set(details).where(itemOf(form));
    return `${checklistOf(form)}#item-${id(form, "itemId")}`;
  });
}

export async function addItem(form: FormData) {
  await act(checklistOf(form), "itemAdded", async () => {
    const tripId = id(form, "tripId");
    const kind = oneOf(form, "kind", itemKind.enumValues);
    const itemLabel = text(form, "label", { required: true });
    assertNoHomeTerms(itemLabel, "homeText");
    if ((await db.$count(tripWorkflow, eq(tripWorkflow.tripId, tripId))) === 0) throw new InvalidInput("tripId");
    const [last] = await db.select({ position: max(checklistItems.position) }).from(checklistItems).where(eq(checklistItems.tripId, tripId));
    await db.insert(checklistItems).values({ tripId, kind, label: itemLabel, code: `own-${crypto.randomUUID()}`, position: (last.position ?? 0) + 1 });
  });
}

export async function removeItem(form: FormData) {
  await act(checklistOf(form), "itemRemoved", async () => {
    await db.delete(checklistItems).where(itemOf(form));
  });
}

export async function deleteTrip(form: FormData) {
  await act(pageOf("trips", form, "tripId"), "tripDeleted", async () => {
    const tripId = id(form, "tripId");
    confirmed(form);
    const mine = (await db.select({ id: photos.id }).from(photos).where(eq(photos.tripId, tripId))).map((p) => p.id);
    const dir = mine.length ? await photoDir() : null; // checked first, so no copies get left on an unplugged drive
    await db.delete(trips).where(eq(trips.id, tripId)); // its stops and photo records go with it (cascade)
    if (dir) await deleteCopies(dir, mine);
    return "/";
  });
}

// ---- Stops ----

export async function addStop(form: FormData) {
  await act(pageOf("trips", form, "tripId"), "stopAdded", async () => {
    const tripId = id(form, "tripId");
    const destinationId = id(form, "destinationId");
    await db.transaction(async (tx) => {
      const [trip] = await tx.select({ id: trips.id }).from(trips).where(eq(trips.id, tripId)).for("update");
      if (!trip) throw new InvalidInput("tripId");
      const [dest] = await tx.select({ id: destinations.id }).from(destinations).where(eq(destinations.id, destinationId));
      if (!dest) throw new InvalidInput("destinationId");
      const [{ last }] = await tx.select({ last: max(tripStops.position) }).from(tripStops).where(eq(tripStops.tripId, tripId));
      await tx.insert(tripStops).values({ tripId, destinationId, position: (last ?? 0) + 1 });
    });
  });
}

export async function moveStop(form: FormData) {
  await act(pageOf("trips", form, "tripId"), "stopMoved", async () => {
    const stopId = id(form, "stopId");
    const up = form.get("direction") === "up";
    await db.transaction(async (tx) => {
      const [stop] = await tx.select().from(tripStops).where(eq(tripStops.id, stopId)).for("update");
      if (!stop) throw new InvalidInput("stopId");
      const [neighbor] = await tx
        .select()
        .from(tripStops)
        .where(and(eq(tripStops.tripId, stop.tripId), up ? lt(tripStops.position, stop.position) : gt(tripStops.position, stop.position)))
        .orderBy(up ? desc(tripStops.position) : asc(tripStops.position))
        .limit(1)
        .for("update");
      if (!neighbor) return; // already first or last
      await tx.update(tripStops).set({ position: neighbor.position }).where(eq(tripStops.id, stop.id));
      await tx.update(tripStops).set({ position: stop.position }).where(eq(tripStops.id, neighbor.id));
    });
  });
}

export async function removeStop(form: FormData) {
  await act(pageOf("trips", form, "tripId"), "stopRemoved", async () => {
    const stopId = id(form, "stopId");
    // its photos would become "Between stops", which downloads include
    const [hidden] = await db
      .select({ id: photos.id })
      .from(photos)
      .innerJoin(tripStops, eq(tripStops.id, photos.stopId))
      .innerJoin(destinations, eq(destinations.id, tripStops.destinationId))
      .where(and(eq(photos.stopId, stopId), eq(destinations.isPrivate, true)))
      .limit(1);
    if (hidden) throw new InvalidInput("privatePhotos");
    await db.delete(tripStops).where(eq(tripStops.id, stopId));
  });
}

// ---- Shot list ----

export async function addShot(form: FormData) {
  await act(pageOf("trips", form, "tripId"), "shotAdded", async () => {
    const values = { stopId: id(form, "stopId"), text: text(form, "shot", { required: true }) };
    assertNoHomeTerms(values.text, "homeText");
    const [stop] = await db
      .select({ id: tripStops.id })
      .from(tripStops)
      .where(and(eq(tripStops.id, values.stopId), eq(tripStops.tripId, id(form, "tripId"))));
    if (!stop) throw new InvalidInput("stopId");
    await db.insert(shots).values(values);
    return stopOf(form);
  });
}

/** Sets the state the button showed rather than flipping it, so a double tap can't undo itself. */
export async function setShotDone(form: FormData) {
  const done = checked(form, "done");
  await act(pageOf("trips", form, "tripId"), done ? "shotDone" : "shotUndone", async () => {
    await db.update(shots).set({ done }).where(eq(shots.id, id(form, "shotId")));
    return stopOf(form);
  });
}

export async function removeShot(form: FormData) {
  await act(pageOf("trips", form, "tripId"), "shotRemoved", async () => {
    await db.delete(shots).where(eq(shots.id, id(form, "shotId")));
    return stopOf(form);
  });
}

// ---- Photos ---- (uploads go through /api/trips/[id]/photos)

/** The ticked photos, only if every one belongs to the trip in the form. */
async function tickedPhotos(form: FormData) {
  const tripId = id(form, "tripId");
  const ids = [...new Set(form.getAll("photo"))];
  if (ids.length === 0 || !ids.every(isId)) throw new InvalidInput("photo");
  if ((await db.$count(photos, and(eq(photos.tripId, tripId), inArray(photos.id, ids)))) !== ids.length) throw new InvalidInput("photo");
  return { tripId, ids };
}

const photosOf = (form: FormData) => `${pageOf("trips", form, "tripId")}#photos`;

/** An empty stop means "Between stops". */
export async function labelPhotos(form: FormData) {
  await act(pageOf("trips", form, "tripId"), "photosLabeled", async () => {
    const { tripId, ids } = await tickedPhotos(form);
    const stopId = form.get("stopId") ? id(form, "stopId") : null;
    if (stopId && (await db.$count(tripStops, and(eq(tripStops.id, stopId), eq(tripStops.tripId, tripId)))) === 0) throw new InvalidInput("stopId");
    await db.update(photos).set({ stopId }).where(inArray(photos.id, ids));
    return photosOf(form);
  });
}

/** Sets the clock fix rather than adding to it, so a double tap can't apply it twice. */
export async function setPhotoClock(form: FormData) {
  await act(pageOf("trips", form, "tripId"), "photosClock", async () => {
    const { ids } = await tickedPhotos(form);
    const minutes = number(form, "minutes", -5_256_000, 5_256_000); // ten years, for a camera that was never set
    if (minutes === null || !Number.isInteger(minutes)) throw new InvalidInput("minutes");
    await db
      .insert(photoCorrections)
      .values(ids.map((photoId) => ({ photoId, timeOffsetMinutes: minutes })))
      .onConflictDoUpdate({ target: photoCorrections.photoId, set: { timeOffsetMinutes: minutes } });
    return photosOf(form);
  });
}

/** Sent from the timeline, so it goes back there, to the same photo. */
export async function setFavorite(form: FormData) {
  const favorite = checked(form, "favorite");
  await act(pageOf("trips", form, "tripId"), favorite ? "photoFavorite" : "photoUnfavorite", async () => {
    const [tripId, photoId] = [id(form, "tripId"), id(form, "photoId")];
    await db.update(photos).set({ favorite }).where(and(eq(photos.id, photoId), eq(photos.tripId, tripId)));
    return `/trips/${tripId}/timeline#photo-${photoId}`;
  });
}

export async function deletePhotos(form: FormData) {
  await act(pageOf("trips", form, "tripId"), "photosDeleted", async () => {
    const { ids } = await tickedPhotos(form);
    confirmed(form);
    const dir = await photoDir();
    await db.delete(photos).where(inArray(photos.id, ids)); // first, so a listed photo always has its files
    await deleteCopies(dir, ids);
    return photosOf(form);
  });
}

// ---- Destinations ----

export async function createDestination(form: FormData) {
  await act("/destinations", "destinationCreated", async () => {
    const [dest] = await db.insert(destinations).values(destinationFields(form)).returning({ id: destinations.id });
    return `/destinations/${dest.id}`;
  });
}

export async function updateDestination(form: FormData) {
  await act(pageOf("destinations", form, "destinationId"), "destinationSaved", async () => {
    await db.update(destinations).set(destinationFields(form)).where(eq(destinations.id, id(form, "destinationId")));
  });
}

export async function deleteDestination(form: FormData) {
  await act(pageOf("destinations", form, "destinationId"), "destinationDeleted", async () => {
    const destinationId = id(form, "destinationId");
    confirmed(form);
    if ((await db.$count(tripStops, eq(tripStops.destinationId, destinationId))) > 0) throw new InvalidInput("inUse");
    await db.delete(destinations).where(eq(destinations.id, destinationId)); // its sources go with it
    return "/destinations";
  });
}

// ---- Sources ----

export async function addSource(form: FormData) {
  await act(pageOf("destinations", form, "destinationId"), "sourceAdded", async () => {
    const destinationId = id(form, "destinationId");
    const values = {
      destinationId,
      url: httpUrl(form, "url"),
      note: text(form, "note", { max: 1000 }),
      checkedOn: day(form, "checkedOn", { required: true })!,
    };
    assertNoHomeTerms(`${values.url}\n${values.note}`, "homeText");
    const [dest] = await db.select({ id: destinations.id }).from(destinations).where(eq(destinations.id, destinationId));
    if (!dest) throw new InvalidInput("destinationId");
    await db.insert(sourceReferences).values(values);
  });
}

export async function deleteSource(form: FormData) {
  await act(pageOf("destinations", form, "destinationId"), "sourceRemoved", async () => {
    await db.delete(sourceReferences).where(eq(sourceReferences.id, id(form, "sourceId")));
  });
}

// ---- Drafts ----

const draftsOf = (form: FormData) => {
  const piece = pieceOf(form.get("piece"));
  return isId(form.get("tripId")) && piece ? `${pageOf("trips", form, "tripId")}/drafts/${piece.code}` : "/board";
};
const pieceIn = (form: FormData): Piece => {
  const piece = pieceOf(form.get("piece"));
  if (!piece) throw new InvalidInput("tripId");
  return piece;
};

export async function pasteDrafts(form: FormData) {
  await act(draftsOf(form), "draftsAdded", async () => {
    await draftFromPaste(id(form, "tripId"), pieceIn(form), text(form, "hash"), text(form, "answer", { required: true, max: 100_000 }));
  });
}

/** Costs money. Does nothing unless the owner set all the AI values and turned AI on. */
export async function draftWithApi(form: FormData) {
  await act(draftsOf(form), "draftsAdded", async () => {
    const config = apiConfig();
    if (!config) throw new InvalidInput("aiOff");
    await draftFromApi(id(form, "tripId"), pieceIn(form), text(form, "hash"), id(form, "key"), config, anthropicProvider(config));
  });
}

/** Saves the owner's version beside the AI's, which never changes. */
export async function saveDraftEdit(form: FormData) {
  await act(draftsOf(form), "draftSaved", async () => {
    const [draftId, tripId] = [id(form, "draftId"), id(form, "tripId")];
    const mine = text(form, "text", { required: true, max: 11_000 });
    await assertNoHomeData(mine, "draftText");
    if ((await db.$count(aiDrafts, and(eq(aiDrafts.id, draftId), eq(aiDrafts.tripId, tripId)))) === 0) throw new InvalidInput("draftId");
    await db.insert(aiDraftEdits).values({ draftId, text: mine }).onConflictDoUpdate({ target: aiDraftEdits.draftId, set: { text: mine, updatedAt: new Date() } });
    return `${draftsOf(form)}#draft-${draftId}`;
  });
}

export async function setAiEnabled(form: FormData) {
  const on = checked(form, "enabled");
  await act(draftsOf(form), on ? "aiOn" : "aiOff", async () => {
    if (on && !apiConfig()) throw new InvalidInput("aiOff");
    const value = String(on);
    await db.insert(settings).values({ key: "ai_enabled", value }).onConflictDoUpdate({ target: settings.key, set: { value } });
  });
}
