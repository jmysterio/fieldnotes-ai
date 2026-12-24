// Turns an upload into two small copies. The upload itself is always deleted, whatever happens.
import { createHash, randomUUID } from "node:crypto";
import { mkdir, open, rm } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { readCamera, type Camera } from "./exif";
import { uploadDir, type Size } from "./files";

export const MAX_BYTES = 25 * 1024 * 1024;
const MAX_PIXELS = 100_000_000;
const LONG_EDGE: Record<Size, number> = { display: 2000, thumb: 400 };

sharp.cache(false); // otherwise it can keep the upload open, and Windows won't delete an open file

export class BadPhoto extends Error {
  constructor(public reason: "type" | "tooBig" | "unreadable") {
    super(`photo refused: ${reason}`);
    this.name = "BadPhoto";
  }
}

/** The real type, from the file's first bytes. The name and the browser's claim don't count. */
function typeOf(head: Buffer): "image/jpeg" | "image/png" | null {
  if (head.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  return null;
}

export type Upload = { path: string; sha256: string; bytes: number; mime: "image/jpeg" | "image/png" };

async function* chunksOf(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  try {
    for (let r = await reader.read(); !r.done; r = await reader.read()) yield r.value;
  } finally {
    await reader.cancel().catch(() => {}); // stops the rest of a refused upload
  }
}

/** Streams a request body to a temporary file, stopping at the size limit, then hands it to `work`. */
export async function withUpload<T>(body: ReadableStream<Uint8Array>, work: (u: Upload) => Promise<T>): Promise<T> {
  await mkdir(uploadDir(), { recursive: true });
  const path = join(uploadDir(), `${randomUUID()}.upload`);
  try {
    const hash = createHash("sha256");
    let bytes = 0;
    let head = Buffer.alloc(0);
    const file = await open(path, "wx", 0o600);
    try {
      for await (const chunk of chunksOf(body)) {
        bytes += chunk.byteLength;
        if (bytes > MAX_BYTES) throw new BadPhoto("tooBig");
        if (head.length < 8) head = Buffer.concat([head, chunk]).subarray(0, 8);
        hash.update(chunk);
        await file.writeFile(chunk);
      }
    } finally {
      await file.close();
    }
    const mime = typeOf(head);
    if (!mime) throw new BadPhoto("type");
    return await work({ path, sha256: hash.digest("hex"), bytes, mime });
  } finally {
    await rm(path, { force: true });
  }
}

export type Processed = { copies: Record<Size, Buffer>; width: number; height: number; camera: Camera };

/** Two upright JPEG copies with no metadata at all (sharp leaves it out unless asked), plus the camera facts. */
export async function makeCopies(path: string): Promise<Processed> {
  try {
    const { exif } = await sharp(path, { limitInputPixels: MAX_PIXELS }).metadata();
    const copy = (size: Size) =>
      sharp(path, { limitInputPixels: MAX_PIXELS })
        .rotate()
        .resize({ width: LONG_EDGE[size], height: LONG_EDGE[size], fit: "inside", withoutEnlargement: true })
        .flatten({ background: "#ffffff" })
        .jpeg({ quality: 82 })
        .toBuffer({ resolveWithObject: true });
    const display = await copy("display");
    const thumb = await copy("thumb");
    return {
      copies: { display: display.data, thumb: thumb.data },
      width: display.info.width,
      height: display.info.height,
      camera: readCamera(exif),
    };
  } catch (e) {
    throw new BadPhoto(e instanceof Error && /pixel limit/i.test(e.message) ? "tooBig" : "unreadable");
  }
}
