import { describe, expect, it } from "vitest";
import { homeDestination } from "./home-logic";

describe("homeDestination", () => {
  it("single wedding and no guest memberships goes to the dashboard", () => {
    expect(homeDestination(["abc"], 0)).toBe("/w/abc");
  });
  it("guest of another wedding, several weddings or none go to /me", () => {
    expect(homeDestination(["abc"], 1)).toBe("/me");
    expect(homeDestination(["a", "b"], 0)).toBe("/me");
    expect(homeDestination([], 0)).toBe("/me");
    expect(homeDestination([], 2)).toBe("/me");
  });
});