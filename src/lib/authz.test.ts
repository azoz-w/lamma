import { describe, expect, it } from "vitest";
import { canViewPhotoRule, type PhotoAccessInput } from "./authz";

const future = new Date(Date.now() + 86_400_000);
const past = new Date(Date.now() - 86_400_000);
const photo = (o: Partial<PhotoAccessInput> = {}, expires = future): PhotoAccessInput => ({
  status: "APPROVED",
  sharedGroupIds: ["g1"],
  wedding: { brideId: "bride", albumExpiresAt: expires },
  ...o,
});

describe("canViewPhotoRule", () => {
  it("bride always, even pending and expired", () => {
    expect(canViewPhotoRule(photo({ status: "PENDING", sharedGroupIds: [] }, past), "bride", null)).toBe(true);
  });
  it("guest sees approved, shared, unexpired", () => {
    expect(canViewPhotoRule(photo(), "u", "g1")).toBe(true);
  });
  it("guest denied when pending/rejected", () => {
    expect(canViewPhotoRule(photo({ status: "PENDING" }), "u", "g1")).toBe(false);
    expect(canViewPhotoRule(photo({ status: "REJECTED" }), "u", "g1")).toBe(false);
  });
  it("guest denied when not shared with her group", () => {
    expect(canViewPhotoRule(photo(), "u", "g2")).toBe(false);
  });
  it("guest denied after expiry", () => {
    expect(canViewPhotoRule(photo({}, past), "u", "g1")).toBe(false);
  });
  it("non-member denied", () => {
    expect(canViewPhotoRule(photo(), "u", null)).toBe(false);
  });
});
