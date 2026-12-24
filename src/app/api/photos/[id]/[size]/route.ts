import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { denyUnlessOwner } from "@/lib/auth";
import { db } from "@/lib/db";
import { photos } from "@/lib/db/schema";
import { isId } from "@/lib/form";
import { photoDir, photoFile, SIZES, StorageUnavailable } from "@/lib/photos/files";

/** One of a photo's two copies, found by the photo's id. */
export async function GET(req: NextRequest, { params }: RouteContext<"/api/photos/[id]/[size]">) {
  const denied = await denyUnlessOwner(req);
  if (denied) return denied;

  const { id, size: asked } = await params;
  const size = SIZES.find((s) => s === asked);
  const [photo] = size && isId(id) ? await db.select({ id: photos.id }).from(photos).where(eq(photos.id, id)) : [];
  if (!size || !photo) return NextResponse.json({ error: "not found" }, { status: 404 });

  try {
    const file = await readFile(join(await photoDir(), photoFile(photo.id, size)));
    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "private, max-age=86400", // a photo's copies never change
        "Content-Security-Policy": "default-src 'none'",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    if (e instanceof StorageUnavailable || (e as NodeJS.ErrnoException).code === "ENOENT") {
      return NextResponse.json({ error: "storage" }, { status: 503 });
    }
    throw e;
  }
}
