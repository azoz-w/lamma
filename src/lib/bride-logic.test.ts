import { describe, expect, it } from "vitest";
import {
  arDigits, arNumber, daysUntil, extFor, formatBytesAr, guestsReached, newShareRows,
  arRelativeTime, photosNeedingShare, storageLabelAr, storagePercent, waThanksLink,
} from "./bride-logic";

describe("formatting", () => {
  it("converts digits", () => expect(arDigits(1204)).toBe("١٢٠٤"));
  it("uses Arabic decimal separator", () => expect(arNumber(1.26)).toBe("١٫٣"));
  it("formats sizes", () => {
    expect(formatBytesAr(2048)).toBe("٢ كيلوبايت");
    expect(formatBytesAr(5 * 1024 ** 2)).toBe("٥ ميجابايت");
    expect(formatBytesAr(1.2 * 1024 ** 3)).toBe("١٫٢ جيجابايت");
  });
  it("storage label and percent", () => {
    expect(storageLabelAr(1.2 * 1024 ** 3, 5 * 1024 ** 3)).toBe("١٫٢ من ٥ جيجابايت");
    expect(storagePercent(1.25 * 1024 ** 3, 5 * 1024 ** 3)).toBe(25);
    expect(storagePercent(10, 0)).toBe(0);
    expect(storagePercent(99, 10)).toBe(100);
  });
});

describe("daysUntil", () => {
  const date = new Date("2027-02-18T00:00:00Z");
  it("counts days", () => expect(daysUntil(date, new Date("2027-02-08T15:00:00Z"))).toBe(10));
  it("zero on the day", () => expect(daysUntil(date, new Date("2027-02-18T23:00:00Z"))).toBe(0));
  it("negative after", () => expect(daysUntil(date, new Date("2027-02-20T01:00:00Z"))).toBe(-2));
});

describe("sharing", () => {
  const photos = [
    { id: "a", sharedGroupIds: [] },
    { id: "b", sharedGroupIds: ["g1"] },
    { id: "c", sharedGroupIds: ["g1", "g2"] },
  ];
  it("filters photos not shared with every group", () => {
    expect(photosNeedingShare(photos, ["g1", "g2"]).map((p) => p.id)).toEqual(["a", "b"]);
  });
  it("skips existing pairs and unknown photos", () => {
    expect(newShareRows(photos, ["a", "b", "zzz", "a"], ["g1", "g2"])).toEqual([
      { photoId: "a", groupId: "g1" },
      { photoId: "a", groupId: "g2" },
      { photoId: "b", groupId: "g2" },
    ]);
  });
  it("counts distinct guests, not the bride", () => {
    const m = [
      { userId: "1", groupId: "g1", role: "BRIDE" as const },
      { userId: "2", groupId: "g1", role: "GUEST" as const },
      { userId: "3", groupId: "g2", role: "GUEST" as const },
      { userId: "4", groupId: "g3", role: "GUEST" as const },
    ];
    expect(guestsReached(m, ["g1", "g2"])).toBe(2);
  });
});

describe("misc", () => {
  it("builds wa.me link", () => {
    const l = waThanksLink("شكراً", "https://x.test");
    expect(l.startsWith("https://wa.me/?text=")).toBe(true);
    expect(decodeURIComponent(l)).toContain("https://x.test");
  });
  it("extension", () => {
    expect(extFor("image/png", "a/b.bin")).toBe("png");
    expect(extFor("image/x", "a/b.tif")).toBe("tif");
  });
});

describe("arRelativeTime", () => {
  const now = new Date("2026-01-10T12:00:00Z");
  const ago = (ms: number) => arRelativeTime(new Date(now.getTime() - ms), now);
  it("formats units with Arabic digits", () => {
    expect(ago(10_000)).toBe("الآن");
    expect(ago(5 * 60_000)).toBe("قبل ٥ دقائق");
    expect(ago(2 * 3_600_000)).toBe("قبل ساعتين");
    expect(ago(3 * 86_400_000)).toBe("قبل ٣ أيام");
  });
});
