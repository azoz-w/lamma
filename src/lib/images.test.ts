import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { sanitizeOriginal } from "./images";

const gpsExif = {
  IFD0: { Make: "TestPhone", Model: "X1" },
  IFD3: {
    GPSLatitudeRef: "N",
    GPSLatitude: "24/1 42/1 0/1",
    GPSLongitudeRef: "E",
    GPSLongitude: "46/1 40/1 0/1",
  },
};

async function jpegWithGps(w = 40, h = 20, orientation?: number) {
  let img = sharp({ create: { width: w, height: h, channels: 3, background: "#c33" } }).withExif(gpsExif);
  if (orientation) img = img.withMetadata({ orientation });
  return img.jpeg({ quality: 90 }).toBuffer();
}

describe("sanitizeOriginal", () => {
  it("test fixture really contains GPS EXIF", async () => {
    const m = await sharp(await jpegWithGps()).metadata();
    expect(m.exif).toBeDefined();
    expect(m.exif!.includes(Buffer.from("TestPhone"))).toBe(true);
  });

  it("removes GPS and other EXIF from JPEG", async () => {
    const out = await sanitizeOriginal(await jpegWithGps());
    const m = await sharp(out.buffer).metadata();
    expect(m.exif).toBeUndefined();
    expect(out.buffer.includes(Buffer.from("TestPhone"))).toBe(false);
    expect(out.contentType).toBe("image/jpeg");
    expect([out.width, out.height]).toEqual([40, 20]);
  });

  it("applies orientation to pixels and reports rotated dimensions", async () => {
    const out = await sanitizeOriginal(await jpegWithGps(40, 20, 6));
    const m = await sharp(out.buffer).metadata();
    expect([m.width, m.height]).toEqual([20, 40]);
    expect(m.orientation).toBeUndefined();
    expect([out.width, out.height]).toEqual([20, 40]);
  });

  it("keeps format for PNG and WebP", async () => {
    const base = sharp({ create: { width: 8, height: 8, channels: 3, background: "#fff" } });
    expect((await sanitizeOriginal(await base.clone().png().toBuffer())).contentType).toBe("image/png");
    expect((await sanitizeOriginal(await base.clone().webp().toBuffer())).contentType).toBe("image/webp");
  });

  it("rejects non-images", async () => {
    await expect(sanitizeOriginal(Buffer.from("not an image"))).rejects.toThrow();
  });
});
