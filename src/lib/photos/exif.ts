// Reads three things from a photo's EXIF block: when it was taken, and the camera's make and model.
// It never looks at the GPS block, so a location can't be saved by accident (owner, 2026-12-24).
export type Camera = { capturedAt: string | null; make: string | null; model: string | null };

const MAKE = 0x010f, MODEL = 0x0110, EXIF_BLOCK = 0x8769, TAKEN = 0x9003;
const TEXT = 2, LONG = 4;

/** "2026:11:28 10:15:00" to "2026-11-28 10:15:00", or null when it isn't a real date (cameras write zeros). */
function cameraTime(v: string | null): string | null {
  const m = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(v ?? "");
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}`;
  const d = new Date(`${iso}Z`);
  return Number(m[1]) > 0 && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso) ? iso.replace("T", " ") : null;
}

export function readCamera(exif: Buffer | undefined): Camera {
  const none: Camera = { capturedAt: null, make: null, model: null };
  if (!exif) return none;
  try {
    const t = exif.subarray(exif.toString("latin1", 0, 6) === "Exif\0\0" ? 6 : 0);
    const little = t.toString("latin1", 0, 2) === "II";
    const u16 = (at: number) => (little ? t.readUInt16LE(at) : t.readUInt16BE(at));
    const u32 = (at: number) => (little ? t.readUInt32LE(at) : t.readUInt32BE(at));
    /** Where a tag's entry starts in the block at `block`, if it's there with the type we expect. */
    const find = (block: number, tag: number, type: number) => {
      for (let i = 0, n = u16(block); i < n; i++) {
        const at = block + 2 + i * 12;
        if (u16(at) === tag) return u16(at + 2) === type ? at : null;
      }
      return null;
    };
    const textAt = (block: number, tag: number) => {
      const at = find(block, tag, TEXT);
      if (at === null) return null;
      const length = u32(at + 4);
      const from = length <= 4 ? at + 8 : u32(at + 8);
      const v = t.toString("utf8", from, from + Math.min(length, 100)).split("\0")[0];
      return v.replace(/[\p{C}]/gu, "").trim() || null;
    };
    const main = u32(4);
    const more = find(main, EXIF_BLOCK, LONG);
    return {
      make: textAt(main, MAKE),
      model: textAt(main, MODEL),
      capturedAt: more === null ? null : cameraTime(textAt(u32(more + 8), TAKEN)),
    };
  } catch {
    return none; // a damaged block reads past its end; the photo itself is still fine
  }
}
