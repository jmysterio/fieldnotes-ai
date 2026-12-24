import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { readCamera } from "@/lib/photos/exif";
import { idInName, photoFile } from "@/lib/photos/files";
import { fakePhoto } from "../fake-photo";

const nothing = { capturedAt: null, make: null, model: null };
const exifOf = async (photo: Buffer) => (await sharp(photo).metadata()).exif!;

describe("readCamera", () => {
  it("reads the time, make and model, and nothing else", async () => {
    expect(readCamera(await exifOf(await fakePhoto()))).toEqual({ capturedAt: "2026-11-28 10:15:00", make: "Fakecam", model: "FC-1" });
  });

  it.each(["0000:00:00 00:00:00", "2026:02:30 10:00:00", "2026:11:28 25:00:00", "yesterday"])("doesn't invent a time from %j", async (taken) => {
    expect(readCamera(await exifOf(await fakePhoto({ taken }))).capturedAt).toBeNull();
  });

  it("reads the other byte order", () => {
    // big-endian: one entry, Make = "Abc"
    const t = Buffer.from("4d4d002a00000008" + "0001" + "010f000200000004" + "41626300" + "00000000", "hex");
    expect(readCamera(t)).toEqual({ ...nothing, make: "Abc" });
  });

  it("gives up quietly on missing, cut-off or junk data, wherever it's cut", async () => {
    expect(readCamera(undefined)).toEqual(nothing);
    expect(readCamera(Buffer.from("junk"))).toEqual(nothing);
    const exif = await exifOf(await fakePhoto());
    for (let n = 0; n < exif.length; n++) expect(() => readCamera(exif.subarray(0, n))).not.toThrow();
  });
});

describe("photo file names", () => {
  const id = "0b6f0a52-6f49-4c2e-9b0e-6d0f6f0e8c11";
  it("only recognizes the app's own files", () => {
    expect(idInName(photoFile(id, "thumb"))).toBe(id);
    expect(idInName(`${photoFile(id, "display")}.${id}.tmp`)).toBe(id);
    for (const n of ["IMG_1234.jpg", `${id}.jpg`, `${id}-display.jpg.bak`, `x${id}-thumb.jpg`]) expect(idInName(n)).toBeNull();
  });
});
