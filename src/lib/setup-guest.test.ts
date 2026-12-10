import { describe, expect, it } from "vitest";
import { inviteUrl, waLink } from "./wa";
import { sg } from "./strings/setup-guest";
import { albumExpiry } from "./codes";
import { daysLeft, formatTime } from "./format";
import { parseCategory, validateUpload } from "./upload-validate";

describe("wa", () => {
  it("builds an encoded wa.me link containing the invite url", () => {
    const url = inviteUrl("https://lamma.app/", "abc123");
    expect(url).toBe("https://lamma.app/i/abc123");
    const link = waLink(sg.groups.waMessage("نورة", url));
    expect(link.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(link.slice("https://wa.me/?text=".length))).toContain(url);
  });
});

describe("dates", () => {
  it("expires one month after", () => {
    expect(albumExpiry(new Date("2027-02-18T00:00:00Z")).toISOString()).toBe("2027-03-18T00:00:00.000Z");
  });
  it("formats time", () => {
    expect(formatTime("20:00")).toBe("٨:٠٠ مساءً");
    expect(formatTime("09:30")).toBe("٩:٣٠ صباحاً");
    expect(formatTime(null)).toBe("");
  });
  it("counts days left", () => {
    expect(daysLeft(new Date("2027-01-10T00:00:00Z"), new Date("2027-01-01T00:00:00Z"))).toBe(9);
    expect(daysLeft(new Date("2026-01-01T00:00:00Z"), new Date("2027-01-01T00:00:00Z"))).toBe(0);
  });
});

describe("upload validation", () => {
  it("checks type, size and storage", () => {
    expect(validateUpload({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(validateUpload({ type: "application/pdf", size: 1000 })).toBe("type");
    expect(validateUpload({ type: "image/png", size: 26 * 1024 * 1024 })).toBe("size");
    expect(validateUpload({ type: "image/png", size: 0 })).toBe("empty");
    expect(validateUpload({ type: "image/png", size: 100 }, { used: 950n, limit: 1000n })).toBe("full");
    expect(validateUpload({ type: "image/png", size: 50 }, { used: 950n, limit: 1000n })).toBeNull();
  });
  it("parses category", () => {
    expect(parseCategory("PREP")).toBe("PREP");
    expect(parseCategory("x")).toBeNull();
  });
});
