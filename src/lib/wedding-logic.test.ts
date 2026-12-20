import { describe, expect, it } from "vitest";
import {
  albumDaysLeft,
  confirmationMatches,
  decideGroupDelete,
  detailsUpdateData,
  isAlbumExpired,
  moveId,
} from "./wedding-logic";

const base = { brideName: "نورة", time: null, venue: null, city: null };

describe("detailsUpdateData", () => {
  const current = { date: new Date("2027-03-18T00:00:00Z"), albumExpiresAt: new Date("2027-04-18T00:00:00Z") };
  it("recomputes expiry (+1 month) when the date changes", () => {
    const d = detailsUpdateData({ ...base, date: new Date("2027-05-10T00:00:00Z") }, current);
    expect(d.albumExpiresAt.toISOString()).toBe("2027-06-10T00:00:00.000Z");
  });
  it("keeps expiry when the date is unchanged (e.g. album ended early)", () => {
    const ended = { ...current, albumExpiresAt: new Date("2026-01-01T00:00:00Z") };
    expect(detailsUpdateData({ ...base, date: current.date }, ended).albumExpiresAt).toEqual(ended.albumExpiresAt);
  });
});

describe("decideGroupDelete", () => {
  it("blocks groups with guests and the last group", () => {
    expect(decideGroupDelete(2, 3)).toEqual({ ok: false, reason: "has-guests" });
    expect(decideGroupDelete(0, 1)).toEqual({ ok: false, reason: "last-group" });
    expect(decideGroupDelete(0, 3)).toEqual({ ok: true });
  });
});

describe("moveId", () => {
  it("swaps neighbours and stops at the ends", () => {
    expect(moveId(["a", "b", "c"], "b", "up")).toEqual(["b", "a", "c"]);
    expect(moveId(["a", "b", "c"], "b", "down")).toEqual(["a", "c", "b"]);
    expect(moveId(["a", "b"], "a", "up")).toEqual(["a", "b"]);
    expect(moveId(["a", "b"], "x", "down")).toEqual(["a", "b"]);
  });
});

describe("confirmationMatches", () => {
  it("compares the typed name loosely but not empty", () => {
    expect(confirmationMatches("  نورة ", "نورة")).toBe(true);
    expect(confirmationMatches("نــورة", "نورة")).toBe(true);
    expect(confirmationMatches("سارة", "نورة")).toBe(false);
    expect(confirmationMatches("", "")).toBe(false);
  });
});

describe("album expiry helpers", () => {
  const now = new Date("2027-04-18T12:00:00Z");
  it("expired at/after the instant", () => {
    expect(isAlbumExpired(new Date("2027-04-18T12:00:00Z"), now)).toBe(true);
    expect(isAlbumExpired(new Date("2027-04-19T00:00:00Z"), now)).toBe(false);
  });
  it("days left rounds up, floors at 0", () => {
    expect(albumDaysLeft(new Date("2027-04-19T00:00:00Z"), now)).toBe(1);
    expect(albumDaysLeft(new Date("2027-01-01T00:00:00Z"), now)).toBe(0);
  });
});
