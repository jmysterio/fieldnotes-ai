import sharp from "sharp";

let shade = 0;
/** A made-up JPEG with camera facts and a GPS block, different every time unless the color is given. */
export async function fakePhoto({ taken = "2026:11:28 10:15:00", width = 3000, height = 1500, color = `rgb(${shade++ % 256}, ${Date.now() % 256}, ${Math.floor(Math.random() * 256)})` } = {}): Promise<Buffer> {
  return sharp({ create: { width, height, channels: 3, background: color } })
    .withExif({
      IFD0: { Make: "Fakecam", Model: "FC-1", Artist: "Somebody Private" },
      IFD2: { DateTimeOriginal: taken },
      IFD3: { GPSLatitudeRef: "N", GPSLatitude: "41/1 6/1 0/1", GPSLongitudeRef: "W", GPSLongitude: "81/1 5/1 0/1" },
    })
    .jpeg()
    .toBuffer();
}
