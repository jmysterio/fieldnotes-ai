import { join } from "node:path";
import { type NextRequest } from "next/server";
import { denyUnlessOwner, isSameOrigin, seeOther } from "@/lib/auth";
import { InvalidInput, isId } from "@/lib/form";
import { assertNoHomeData, HomeDataError } from "@/lib/home-guard";
import { photoDir, photoFile, StorageUnavailable } from "@/lib/photos/files";
import { sharedPhotos } from "@/lib/photos/share";
import { zipResponse } from "@/lib/zip";

/** The ticked photos of one trip as a ZIP: the app's own copies, which never hold location or camera data. */
export async function POST(req: NextRequest, { params }: RouteContext<"/api/trips/[id]/zip">) {
  const denied = await denyUnlessOwner(req);
  if (denied) return denied;
  if (!isSameOrigin(req)) return new Response(null, { status: 403 });
  const { id } = await params;
  if (!isId(id)) return new Response(null, { status: 404 });

  const back = (error: string) => seeOther(`/trips/${id}/download?error=${error}`);
  try {
    const ticked = new Set((await req.formData()).getAll("photo"));
    const chosen = (await sharedPhotos(id)).list.filter((p) => ticked.has(p.id));
    if (chosen.length === 0) return back("noPhotos");
    await assertNoHomeData(chosen.map((p) => p.file).join("\n"), "exportBlocked");
    const dir = await photoDir();
    const day = new Date().toLocaleDateString("en-CA");
    return await zipResponse(`fieldbook-photos-${day}.zip`, chosen.map((p) => ({ name: p.file, path: join(dir, photoFile(p.id, "display")) })));
  } catch (e) {
    if (e instanceof InvalidInput) return back(e.field);
    if (e instanceof HomeDataError) return back(e.context);
    if (e instanceof StorageUnavailable) return back("photoFiles");
    throw e;
  }
}
