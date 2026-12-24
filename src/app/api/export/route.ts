import { join } from "node:path";
import { asc, desc, eq, sql } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { denyUnlessOwner, seeOther } from "@/lib/auth";
import { db } from "@/lib/db";
import { aiDraftEdits, aiDrafts, checklistItems, destinations, photoCameraMeta, photoCorrections, photos, settings, shots, sourceReferences, trips, tripStops, tripWorkflow } from "@/lib/db/schema";
import { InvalidInput } from "@/lib/form";
import { assertNoHomeData, HomeDataError } from "@/lib/home-guard";
import { photoDir, photoFile, StorageUnavailable } from "@/lib/photos/files";
import { zipResponse } from "@/lib/zip";

/** Every piece of text inside a value, one per line. Scanning the JSON itself would trip over its keys and \n codes. */
const textIn = (v: unknown): string =>
  typeof v === "string" ? v : v && typeof v === "object" ? Object.values(v).map(textIn).join("\n") : "";

/** Goes up when a field is renamed, removed or changes meaning. What each version holds: docs/export-format.md. */
const VERSION = 1;

/**
 * "Download my data": every trip, stop, shot, photo's facts, checklist, draft, destination and source as one readable JSON file.
 * With ?photos=1, a ZIP of that file plus the app's photo copies.
 * Private places are left out (name, town, coordinates, notes, sources, and their stops' shots and photos). Route links and sessions never go in.
 * If the owner's own text still names a private place, nothing downloads and the browser goes to the page that needs fixing.
 */
export async function GET(req: NextRequest) {
  const denied = await denyUnlessOwner(req);
  if (denied) return denied;

  // one snapshot, so a stop can't point at a place added after the places were read
  const rows = await db.transaction(
    async (tx) => ({
      trips: await tx.select().from(trips).orderBy(sql`${trips.tripDate} desc nulls first`, desc(trips.createdAt)),
      stops: await tx.select().from(tripStops).orderBy(asc(tripStops.position)),
      shots: await tx.select().from(shots).orderBy(asc(shots.createdAt)),
      items: await tx.select().from(checklistItems).orderBy(asc(checklistItems.position)),
      drafts: await tx.select({ draft: aiDrafts, edited: aiDraftEdits.text }).from(aiDrafts).leftJoin(aiDraftEdits, eq(aiDraftEdits.draftId, aiDrafts.id)).orderBy(asc(aiDrafts.createdAt), asc(aiDrafts.optionIndex)),
      photos: await tx
        .select({ photo: photos, camera: photoCameraMeta, clockFixMinutes: photoCorrections.timeOffsetMinutes })
        .from(photos)
        .leftJoin(photoCameraMeta, eq(photoCameraMeta.photoId, photos.id))
        .leftJoin(photoCorrections, eq(photoCorrections.photoId, photos.id))
        .orderBy(asc(photoCameraMeta.capturedAt), asc(photos.createdAt), asc(photos.id)),
      aiEnabled: (await tx.select().from(settings).where(eq(settings.key, "ai_enabled")))[0]?.value === "true",
      workflow: await tx.select().from(tripWorkflow),
      places: await tx.select().from(destinations).orderBy(asc(destinations.name)),
      sources: await tx.select().from(sourceReferences).orderBy(desc(sourceReferences.checkedOn)),
    }),
    { isolationLevel: "repeatable read", accessMode: "read only" },
  );
  const place = new Map(rows.places.map((d) => [d.id, d]));

  const privateNames = rows.places.filter((d) => d.isPrivate).map((d) => d.name);
  const hiddenStops = new Set(rows.stops.filter((s) => place.get(s.destinationId)!.isPrivate).map((s) => s.id));
  const shown = rows.photos.filter((p) => !p.photo.stopId || !hiddenStops.has(p.photo.stopId));
  /** A camera file's name can't be changed in the app, so one that says too much is left out instead of stopping the download. */
  const safeName = (name: string) =>
    assertNoHomeData(name.replace(/\.[a-z]+$/i, ""), "export", privateNames).then(() => name, (e) => {
      if (e instanceof HomeDataError) return null;
      throw e;
    });
  const names = new Map(await Promise.all(shown.map(async (p) => [p.photo.id, await safeName(p.photo.originalFilename)] as const)));

  const body = {
    format: "xr-fieldbook-export",
    version: VERSION,
    exportedAt: new Date().toISOString(),
    privatePlacesLeftOut: rows.places.filter((d) => d.isPrivate).length,
    privatePhotosLeftOut: rows.photos.length - shown.length,
    settings: { aiEnabled: rows.aiEnabled },
    trips: rows.trips.map((t) => ({
      id: t.id,
      title: t.title,
      date: t.tripDate,
      status: t.status,
      notes: t.notes,
      rideReport: t.rideReport,
      stops: rows.stops
        .filter((s) => s.tripId === t.id)
        .map((s) => {
          const d = place.get(s.destinationId)!;
          if (d.isPrivate) return { place: "Private place" };
          const mine = rows.shots.filter((shot) => shot.stopId === s.id);
          return { place: d.name, placeId: d.id, shots: mine.map((shot) => ({ shot: shot.text, done: shot.done })) };
        }),
      photos: shown
        .filter((p) => p.photo.tripId === t.id)
        .map(({ photo: p, camera, clockFixMinutes }) => ({
          file: `photos/${p.id}.jpg`,
          cameraName: names.get(p.id) ?? null,
          stop: rows.stops.filter((s) => s.tripId === t.id).findIndex((s) => s.id === p.stopId) + 1 || null, // which of the stops above, from 1
          favorite: p.favorite,
          cameraTime: camera?.capturedAt ?? null,
          clockFixMinutes: clockFixMinutes ?? 0,
          cameraMake: camera?.make ?? null,
          cameraModel: camera?.model ?? null,
        })),
      movedTo: rows.workflow.find((w) => w.tripId === t.id)?.manualStage ?? null, // where the owner put it on the board
      checklist: rows.items
        .filter((i) => i.tripId === t.id)
        .map((i) => ({ kind: i.kind, item: i.label, state: i.state, fileLocation: i.fileLocation, postUrl: i.postUrl })),
      drafts: rows.drafts
        .filter((d) => d.draft.tripId === t.id)
        .map(({ draft: d, edited }) => ({ post: d.pieceCode, option: d.optionIndex, source: d.source, model: d.model, createdAt: d.createdAt, original: d.originalText, edited })),
    })),
    destinations: rows.places
      .filter((d) => !d.isPrivate)
      .map((d) => ({
        id: d.id,
        name: d.name,
        town: d.town,
        latitude: d.latitude,
        longitude: d.longitude,
        notes: d.notes,
        research: d.research,
        sources: rows.sources
          .filter((src) => src.destinationId === d.id)
          .map((src) => ({ url: src.url, note: src.note, checkedOn: src.checkedOn })),
      })),
  };

  let page = "";
  try {
    for (const t of body.trips) {
      page = `/trips/${t.id}`;
      // the "Private place" label is ours, not the owner's text
      await assertNoHomeData(textIn({ ...t, checklist: [], drafts: [], stops: t.stops.filter((s) => "placeId" in s) }), "export", privateNames);
      page = `/trips/${t.id}/checklist`;
      await assertNoHomeData(textIn(t.checklist), "export", privateNames);
      for (const d of t.drafts) {
        page = `/trips/${t.id}/drafts/${d.post}`;
        await assertNoHomeData(`${d.original}\n${d.edited ?? ""}`, "export", privateNames);
      }
    }
    for (const d of body.destinations) {
      page = `/destinations/${d.id}`;
      await assertNoHomeData(textIn(d), "export", privateNames);
    }
  } catch (e) {
    if (e instanceof HomeDataError) return seeOther(`${page}?error=exportBlocked`);
    throw e;
  }

  const day = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD on the laptop's clock
  const json = JSON.stringify(body, null, 2);
  if (req.nextUrl.searchParams.get("photos")) {
    try {
      const dir = await photoDir();
      return await zipResponse(`fieldbook-export-${day}.zip`, [
        { name: "fieldbook-export.json", data: new TextEncoder().encode(json) },
        ...shown.map((p) => ({ name: `photos/${p.photo.id}.jpg`, path: join(dir, photoFile(p.photo.id, "display")) })),
      ]);
    } catch (e) {
      if (e instanceof InvalidInput) return seeOther(`/?error=${e.field}`);
      if (e instanceof StorageUnavailable) return seeOther("/?error=photoFiles");
      throw e;
    }
  }
  return new NextResponse(json, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="fieldbook-export-${day}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
