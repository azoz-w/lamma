import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { UploadRejected, checkIncomingSize, fitsQuota, incomingKey, originalKey, processIncoming } from "./uploads";

const MB = 1024 * 1024;

describe("quota reservation", () => {
  it("counts in-flight reservations", () => {
    expect(fitsQuota({ used: 0, reserved: 0, size: 5, limit: 10 })).toBe(true);
    expect(fitsQuota({ used: 4, reserved: 4, size: 2, limit: 10 })).toBe(true);
    expect(fitsQuota({ used: 4, reserved: 5, size: 2, limit: 10 })).toBe(false);
    expect(fitsQuota({ used: BigInt(5) * BigInt(MB), reserved: BigInt(0), size: 6 * MB, limit: BigInt(10) * BigInt(MB) })).toBe(false);
  });
});

describe("keys", () => {
  it("separates incoming and final objects", () => {
    expect(incomingKey("w", "p")).toBe("incoming/w/p");
    expect(originalKey("w", "p")).toBe("originals/w/p");
  });
});

describe("complete-step validation", () => {
  it("rejects missing, oversized and over-declared objects", () => {
    expect(() => checkIncomingSize(null, 10)).toThrow(UploadRejected);
    expect(() => checkIncomingSize(26 * MB, 30 * MB)).toThrow(UploadRejected);
    expect(() => checkIncomingSize(11, 10)).toThrow(UploadRejected);
    expect(() => checkIncomingSize(0, 10)).toThrow(UploadRejected);
    expect(() => checkIncomingSize(10, 10)).not.toThrow();
  });

  it("rejects bytes that are not an image", async () => {
    await expect(processIncoming(Buffer.from("not an image at all"))).rejects.toMatchObject({ reason: "undecodable" });
  });

  it("strips EXIF, resizes display to 1600 and thumb to 480", async () => {
    const src = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#a33" } })
      .jpeg()
      .withExif({ IFD0: { Copyright: "secret-owner" } })
      .toBuffer();
    expect((await sharp(src).metadata()).exif).toBeDefined();
    const out = await processIncoming(src);
    expect(out.width).toBe(3000);
    expect(out.originalType).toBe("image/jpeg");
    expect((await sharp(out.original).metadata()).exif).toBeUndefined();
    const d = await sharp(out.display).metadata();
    const t = await sharp(out.thumb).metadata();
    expect([d.width, d.format]).toEqual([1600, "jpeg"]);
    expect([t.width, t.format]).toEqual([480, "jpeg"]);
  });

  it("does not upscale small images", async () => {
    const src = await sharp({ create: { width: 300, height: 200, channels: 3, background: "#333" } }).png().toBuffer();
    const out = await processIncoming(src);
    expect(out.originalType).toBe("image/png");
    expect((await sharp(out.display).metadata()).width).toBe(300);
  });
});
