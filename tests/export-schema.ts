import { z } from "zod";

/**
 * Version 1 of "Download my data", as docs/export-format.md describes it. Unknown fields fail, so nothing slips into a download unseen.
 * Adding a field: add it here and in the doc. Renaming, removing or changing one: raise VERSION in the export route too.
 */
const text = z.string();
export const exportSchema = z.strictObject({
  format: z.literal("xr-fieldbook-export"),
  version: z.literal(1),
  exportedAt: z.iso.datetime(),
  privatePlacesLeftOut: z.int(),
  privatePhotosLeftOut: z.int(),
  settings: z.strictObject({ aiEnabled: z.boolean() }),
  trips: z.array(
    z.strictObject({
      id: z.uuid(),
      title: text,
      date: z.iso.date().nullable(),
      status: text,
      notes: text,
      rideReport: text.nullable(),
      stops: z.array(
        z.union([
          z.strictObject({ place: z.literal("Private place") }),
          z.strictObject({ place: text, placeId: z.uuid(), shots: z.array(z.strictObject({ shot: text, done: z.boolean() })) }),
        ]),
      ),
      photos: z.array(
        z.strictObject({
          file: text,
          cameraName: text.nullable(),
          stop: z.int().positive().nullable(),
          favorite: z.boolean(),
          cameraTime: text.nullable(),
          clockFixMinutes: z.int(),
          cameraMake: text.nullable(),
          cameraModel: text.nullable(),
        }),
      ),
      movedTo: text.nullable(),
      checklist: z.array(z.strictObject({ kind: text, item: text, state: text, fileLocation: text.nullable(), postUrl: text.nullable() })),
      drafts: z.array(z.strictObject({ post: text, option: z.int(), source: text, model: text.nullable(), createdAt: z.iso.datetime(), original: text, edited: text.nullable() })),
    }),
  ),
  destinations: z.array(
    z.strictObject({
      id: z.uuid(),
      name: text,
      town: text.nullable(),
      latitude: z.number().nullable(),
      longitude: z.number().nullable(),
      notes: text,
      research: text.nullable(),
      sources: z.array(z.strictObject({ url: text, note: text, checkedOn: z.iso.date() })),
    }),
  ),
});
