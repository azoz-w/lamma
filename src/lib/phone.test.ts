import { describe, expect, it } from "vitest";
import { maskPhone, normalizePhone } from "./phone";

describe("normalizePhone", () => {
  it.each([
    ["0500000001", "+966500000001"],
    ["500000001", "+966500000001"],
    ["+966 50 000 0001", "+966500000001"],
    ["00966500000001", "+966500000001"],
    ["966500000001", "+966500000001"],
    ["٠٥٠٠٠٠٠٠٠١", "+966500000001"],
    ["050-000-0001", "+966500000001"],
  ])("%s -> %s", (input, out) => expect(normalizePhone(input)).toBe(out));

  it.each(["", "123", "0400000001", "05000000", "+971500000001", "abc"])("rejects %s", (input) =>
    expect(normalizePhone(input)).toBeNull(),
  );
});

describe("maskPhone", () => {
  it("masks middle digits", () => expect(maskPhone("+966501234567")).toBe("050•••4567"));
});
