import { describe, expect, it } from "vitest";
import { filterGuestsByGroup } from "./guest-logic";

const rows = [
  { id: "1", groupId: "a" },
  { id: "2", groupId: "b" },
];
describe("filterGuestsByGroup", () => {
  it("filters by a known group", () => expect(filterGuestsByGroup(rows, "a", ["a", "b"]).map((r) => r.id)).toEqual(["1"]));
  it("ignores empty or unknown group ids", () => {
    expect(filterGuestsByGroup(rows, undefined, ["a", "b"])).toHaveLength(2);
    expect(filterGuestsByGroup(rows, "zzz", ["a", "b"])).toHaveLength(2);
  });
});