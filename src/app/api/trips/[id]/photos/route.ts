import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { denyUnlessOwner, isSameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";
import { trips } from "@/lib/db/schema";
import { isId } from "@/lib/form";
import { addPhoto } from "@/lib/photos";
import { StorageUnavailable } from "@/lib/photos/files";
import { BadPhoto } from "@/lib/photos/process";

const refuse = (error: string, status: number) => NextResponse.json({ error }, { status });

/** One photo per request: the body is the file itself, and X-Filename is its name, URI-encoded. */
export async function POST(req: NextRequest, { params }: RouteContext<"/api/trips/[id]/photos">) {
  const denied = await denyUnlessOwner(req);
  if (denied) return denied;
  if (!isSameOrigin(req)) return refuse("forbidden", 403);

  const { id } = await params;
  if (!isId(id) || (await db.$count(trips, eq(trips.id, id))) === 0) return refuse("trip", 404);
  if (!req.body) return refuse("type", 415);
  let name = "";
  try {
    name = decodeURIComponent(req.headers.get("x-filename") ?? "");
  } catch {} // a broken name isn't worth losing the photo over

  try {
    const added = await addPhoto(id, name, req.body);
    if (added === "duplicate") return refuse("duplicate", 409);
    if (added === "full") return refuse("full", 507);
    return NextResponse.json(added, { status: 201 });
  } catch (e) {
    if (e instanceof BadPhoto) return refuse(e.reason, e.reason === "tooBig" ? 413 : e.reason === "type" ? 415 : 422);
    if (e instanceof StorageUnavailable) return refuse("storage", 503);
    throw e;
  }
}
