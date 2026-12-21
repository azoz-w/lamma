import { describe, expect, it } from "vitest";
import { DEFAULT_NEXT, safeNext } from "./safe-next";

describe("safeNext", () => {
  it("defaults to /me when missing or not a string", () => {
    expect(safeNext(undefined)).toBe("/me");
    expect(safeNext(null)).toBe(DEFAULT_NEXT);
    expect(safeNext(42)).toBe("/me");
  });
  it("keeps same-origin relative paths", () => {
    expect(safeNext("/w/abc/groups?x=1")).toBe("/w/abc/groups?x=1");
  });
  it("rejects open redirects", () => {
    for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "/a\nb", "evil"]) {
      expect(safeNext(bad)).toBe("/me");
    }
  });
});