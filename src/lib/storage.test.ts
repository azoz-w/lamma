import { beforeAll, afterEach, describe, expect, it } from "vitest";
import * as storage from "./storage";
import { verifyStorageToken } from "./storage-token";

beforeAll(() => {
  process.env.SESSION_SECRET = "test-secret-test-secret-test-secret";
});
afterEach(() => {
  delete process.env.STORAGE_DRIVER;
});

describe("local presign emulation", () => {
  it("points PUT at the dev route with a verifiable token", async () => {
    const p = await storage.presignPut("incoming/w1/p1", "image/jpeg", 100, 600);
    const u = new URL(p.url, "http://x");
    expect(u.pathname).toBe("/api/dev-storage/incoming/w1/p1");
    expect(p.headers["Content-Type"]).toBe("image/jpeg");
    const ok = verifyStorageToken(
      { method: "PUT", key: "incoming/w1/p1", exp: Number(u.searchParams.get("exp")), contentType: "image/jpeg", contentLength: 100 },
      u.searchParams.get("token")!,
    );
    expect(ok).toBe(true);
  });
  it("GET carries the download name and a 5 minute default expiry", async () => {
    const url = new URL(await storage.presignGet("originals/w/p", { downloadName: "photo.jpg" }), "http://x");
    expect(url.searchParams.get("name")).toBe("photo.jpg");
    const ttl = Number(url.searchParams.get("exp")) - Date.now() / 1000;
    expect(ttl).toBeGreaterThan(290);
    expect(ttl).toBeLessThanOrEqual(300);
  });
  it("refuses path traversal", async () => {
    await expect(storage.presignGet("../../etc/passwd")).rejects.toThrow();
    await expect(storage.presignPut("../x", "image/jpeg", 1)).rejects.toThrow();
  });
});

describe("s3 presign", () => {
  it("signs content-type and content-length", async () => {
    process.env.STORAGE_DRIVER = "s3";
    process.env.S3_ENDPOINT = "https://acc.r2.cloudflarestorage.com";
    process.env.S3_BUCKET = "b";
    process.env.S3_ACCESS_KEY_ID = "AKIA";
    process.env.S3_SECRET_ACCESS_KEY = "secret";
    const p = await storage.presignPut("incoming/w/p", "image/jpeg", 4242, 600);
    const u = new URL(p.url);
    expect(u.searchParams.get("X-Amz-Expires")).toBe("600");
    const signed = u.searchParams.get("X-Amz-SignedHeaders")!.split(";");
    expect(signed).toEqual(expect.arrayContaining(["content-type", "content-length", "host"]));
    const g = new URL(await storage.presignGet("originals/w/p", { downloadName: "سارة.jpg", expiresSec: 300 }));
    expect(g.searchParams.get("X-Amz-Expires")).toBe("300");
    expect(g.searchParams.get("response-content-disposition")).toContain("attachment");
  });
});
