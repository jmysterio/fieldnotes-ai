import { and, asc, eq } from "drizzle-orm";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import * as actions from "@/app/actions";
import { GET as exportData } from "@/app/api/export/route";
import BoardPage from "@/app/board/page";
import ChecklistPage from "@/app/trips/[id]/checklist/page";
import { createSession, SESSION_COOKIE } from "@/lib/auth/session";
import { DEFAULT_ITEMS } from "@/lib/board";
import { db, sql } from "@/lib/db";
import { checklistItems, destinations, sessions, trips, tripWorkflow } from "@/lib/db/schema";

let token: string | undefined;
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (name === SESSION_COOKIE && token ? { value: token } : undefined) }),
}));

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};
async function to(p: Promise<unknown>): Promise<string> {
  try {
    await p;
  } catch (e) {
    const digest = (e as { digest?: string }).digest;
    if (digest?.startsWith("NEXT_REDIRECT;")) return digest.split(";").slice(2, -2).join(";");
    throw e;
  }
  throw new Error("did not redirect");
}
const board = async () => renderToStaticMarkup(await BoardPage({ params: Promise.resolve({}), searchParams: Promise.resolve({}) }));
const checklist = async (id: string) => renderToStaticMarkup(await ChecklistPage({ params: Promise.resolve({ id }), searchParams: Promise.resolve({}) }));
const newTrip = async (title = "Loop") => (await db.insert(trips).values({ title }).returning())[0].id;
const complete = (tripId: string, on = true) => to(actions.setTripCompleted(form({ tripId, ...(on && { completed: "on" }) })));
const items = (tripId: string) => db.select().from(checklistItems).where(eq(checklistItems.tripId, tripId)).orderBy(asc(checklistItems.position));
const itemId = async (tripId: string, code: string) => (await db.select().from(checklistItems).where(and(eq(checklistItems.tripId, tripId), eq(checklistItems.code, code))))[0].id;
const set = async (tripId: string, code: string, state: string) => to(actions.setItemState(form({ tripId, itemId: await itemId(tripId, code), state })));
/** The column a trip's card is in. */
const columnOf = async (tripId: string) => (await board()).split("<section").find((s) => s.includes(`/trips/${tripId}/checklist`))?.match(/id="column-(\w+)"/)?.[1];

let tripId: string;
beforeEach(async () => {
  for (const t of [trips, destinations, sessions]) await db.delete(t);
  token = await createSession();
  tripId = await newTrip();
});
afterAll(() => sql.end());

describe("signed out", () => {
  it("both pages go to the login page", async () => {
    token = undefined;
    expect(await to(board())).toBe("/login");
    expect(await to(checklist(tripId))).toBe("/login");
  });
});

describe("making the checklist", () => {
  it("happens once, however often the trip is completed, even at the same moment", async () => {
    expect(await items(tripId)).toHaveLength(0);
    await Promise.all([complete(tripId), complete(tripId)]);
    expect((await items(tripId)).map((i) => [i.kind, i.label])).toEqual(DEFAULT_ITEMS.map((i) => [i.kind, i.label]));
    await set(tripId, "photos", "done");
    await complete(tripId, false);
    expect(await columnOf(tripId)).toBeUndefined(); // planned trips aren't on the board
    await complete(tripId);
    expect(await items(tripId)).toHaveLength(11);
    expect((await items(tripId)).filter((i) => i.state === "done").map((i) => i.code)).toEqual(["photos"]);
  });

  it("an item you removed stays gone, and only your trip changes", async () => {
    const other = await newTrip("Other");
    await complete(tripId);
    await complete(other);
    await to(actions.removeItem(form({ tripId, itemId: await itemId(tripId, "tiktok-video") })));
    expect(await to(actions.addItem(form({ tripId, kind: "edit", label: " Drone clip " })))).toBe(`/trips/${tripId}/checklist?saved=itemAdded`);
    await complete(tripId);
    const labels = (await items(tripId)).map((i) => i.label);
    expect(labels).not.toContain("TikTok video");
    expect(labels.at(-1)).toBe("Drone clip");
    expect(await items(other)).toHaveLength(11);
  });

  it("completing a trip that isn't there does nothing", async () => {
    await complete(crypto.randomUUID());
    expect(await db.$count(tripWorkflow)).toBe(0);
  });
});

describe("the checklist page", () => {
  it("holds the uploads back until every edit is done or skipped, and shows skipped apart from done", async () => {
    expect(await checklist(tripId)).toContain("no checklist yet");
    await complete(tripId);
    for (const code of ["youtube-long", "master-vertical", "reformats"]) await set(tripId, code, "done");
    expect(await checklist(tripId)).toContain("7 waiting");
    expect(await checklist(tripId)).not.toContain("TikTok carousel");
    await set(tripId, "photos", "skipped");
    const html = await checklist(tripId);
    expect(html).toContain("TikTok carousel");
    expect(html.match(/>Done<\/span>/g)).toHaveLength(3);
    expect(html.match(/>Skipped<\/span>/g)).toHaveLength(1);
    expect(html).toContain("4 of 11 finished");
  });

  it("saves an https link and a file location, and refuses anything else", async () => {
    await complete(tripId);
    const item = await itemId(tripId, "youtube-video");
    const save = (fields: Record<string, string>) => to(actions.saveItemDetails(form({ tripId, itemId: item, ...fields })));
    const saved = async () => (await db.select().from(checklistItems).where(eq(checklistItems.id, item))).map((i) => [i.postUrl, i.fileLocation])[0];
    const place = "D:\\Edits\\loop.mp4";
    expect(await save({ postUrl: "https://youtu.be/abc", fileLocation: place })).toBe(`/trips/${tripId}/checklist?saved=itemSaved#item-${item}`);
    expect(await saved()).toEqual(["https://youtu.be/abc", place]);
    for (const postUrl of ["http://youtu.be/abc", "javascript:alert(1)", "youtu.be/abc"]) {
      expect(await save({ postUrl })).toBe(`/trips/${tripId}/checklist?error=postUrl`);
    }
    expect(await save({ fileLocation: "D:\\Zzhometown\\a.mp4" })).toBe(`/trips/${tripId}/checklist?error=homeText`);
    expect(await saved()).toEqual(["https://youtu.be/abc", place]);
    await save({ postUrl: "" });
    expect(await saved()).toEqual(["", place]);
  });

  it("refuses items through another trip, and states and names that don't exist", async () => {
    const other = await newTrip("Other");
    await complete(tripId);
    await complete(other);
    const mine = await itemId(tripId, "photos");
    await to(actions.setItemState(form({ tripId: other, itemId: mine, state: "done" })));
    await to(actions.removeItem(form({ tripId: other, itemId: mine })));
    await to(actions.saveItemDetails(form({ tripId: other, itemId: mine, fileLocation: "x" })));
    expect((await items(tripId)).find((i) => i.id === mine)).toMatchObject({ state: "todo", fileLocation: "" });
    expect(await set(tripId, "photos", "finished")).toContain("error=state");
    expect(await to(actions.addItem(form({ tripId, kind: "edit", label: "" })))).toContain("error=label");
    expect(await to(actions.addItem(form({ tripId, kind: "other", label: "x" })))).toContain("error=kind");
    expect(await to(actions.addItem(form({ tripId, kind: "edit", label: "zzhometown clip" })))).toContain("error=homeText");
    expect(await to(actions.addItem(form({ tripId: await newTrip(), kind: "edit", label: "x" })))).toContain("error=tripId");
  });
});

describe("Download my data", () => {
  const download = () => exportData(new NextRequest("http://localhost:3000/api/export", { headers: { cookie: `${SESSION_COOKIE}=${token}` } }));

  it("has the checklist and where the card was put, and stops at a private place's name", async () => {
    await complete(tripId);
    await set(tripId, "photos", "skipped");
    await to(actions.moveCard(form({ tripId, stage: "ready" })));
    const [trip] = (await (await download()).json()).trips;
    expect(trip.movedTo).toBe("ready");
    expect(trip.checklist).toHaveLength(11);
    expect(trip.checklist[3]).toEqual({ kind: "edit", item: "Photos", state: "skipped", fileLocation: "", postUrl: "" });

    await db.insert(destinations).values({ name: "Friend's garage", isPrivate: true });
    await to(actions.addItem(form({ tripId, kind: "edit", label: "Clip from friend's garage" })));
    expect((await download()).headers.get("location")).toContain(`/trips/${tripId}/checklist?error=exportBlocked`);
  });
});

describe("the board", () => {
  const move = (stage: string, id = tripId) => to(actions.moveCard(form({ tripId: id, stage })));

  it("keeps a card where you put it, ticks nothing, and says when the checklist disagrees", async () => {
    await complete(tripId);
    expect(await columnOf(tripId)).toBe("completed");
    expect(await move("posted")).toBe("/board?saved=cardMoved");
    expect(await columnOf(tripId)).toBe("posted");
    expect((await items(tripId)).every((i) => i.state === "todo")).toBe(true);
    expect(await board()).toContain("The checklist says Completed, with 11 left to do.");

    await set(tripId, "photos", "done"); // the checklist moves on, the card doesn't
    await complete(tripId);
    expect(await columnOf(tripId)).toBe("posted");
    expect(await board()).toContain("The checklist says Editing, with 10 left to do.");

    await move("");
    expect(await columnOf(tripId)).toBe("editing");
    expect(await board()).not.toContain("You put it here");
    await set(tripId, "photos", "todo");
    expect(await columnOf(tripId)).toBe("completed");
  });

  it("works for a trip completed before checklists existed", async () => {
    await db.update(trips).set({ status: "completed" }).where(eq(trips.id, tripId));
    expect(await board()).toContain("No checklist yet");
    await move("editing");
    expect(await columnOf(tripId)).toBe("editing");
    expect(await items(tripId)).toHaveLength(11);
  });

  it("refuses made-up columns and trips that aren't completed", async () => {
    expect(await move("editing")).toBe("/board?error=tripId");
    expect(await move("editing", crypto.randomUUID())).toBe("/board?error=tripId");
    await complete(tripId);
    expect(await move("done")).toBe("/board?error=stage");
    expect(await columnOf(tripId)).toBe("completed");
  });
});
