import { beforeAll, describe, expect, it } from "vitest";
import { signStorageToken, verifyStorageToken, type StorageTokenClaims } from "./storage-token";

beforeAll(() => {
  process.env.SESSION_SECRET = "test-secret-test-secret-test-secret";
});

const now = 1_700_000_000;
const put: StorageTokenClaims = { method: "PUT", key: "incoming/w/p", exp: now + 600, contentType: "image/jpeg", contentLength: 1234 };

describe("storage tokens", () => {
  it("verifies matching claims", () => {
    expect(verifyStorageToken(put, signStorageToken(put), now)).toBe(true);
  });
  it("rejects expired tokens", () => {
    expect(verifyStorageToken(put, signStorageToken(put), now + 601)).toBe(false);
  });
  it.each([
    ["key", { key: "incoming/w/other" }],
    ["method", { method: "GET" as const }],
    ["type", { contentType: "image/png" }],
    ["length", { contentLength: 99999 }],
    ["exp", { exp: now + 9999 }],
  ])("rejects a tampered %s", (_n, change) => {
    expect(verifyStorageToken({ ...put, ...change }, signStorageToken(put), now)).toBe(false);
  });
  it("rejects garbage and wrong-secret tokens", () => {
    expect(verifyStorageToken(put, "nope", now)).toBe(false);
    const t = signStorageToken(put);
    process.env.SESSION_SECRET = "another-secret-another-secret-another";
    expect(verifyStorageToken(put, t, now)).toBe(false);
    process.env.SESSION_SECRET = "test-secret-test-secret-test-secret";
  });
  it("binds the download name", () => {
    const get: StorageTokenClaims = { method: "GET", key: "originals/w/p", exp: now + 60, downloadName: "a.jpg" };
    expect(verifyStorageToken({ ...get, downloadName: "b.jpg" }, signStorageToken(get), now)).toBe(false);
  });
});
