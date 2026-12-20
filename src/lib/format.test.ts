import { describe, expect, it } from "vitest";
import { kashida } from "./format";

describe("kashida", () => {
  it("elongates joinable single-word names", () => {
    expect(kashida("نورة")).toBe("نـــورة");
    expect(kashida("سارة")).toBe("سـارة".replace("ـ", "ـــ"));
  });
  it("leaves non-joining starts, short and multi-word names alone", () => {
    expect(kashida("ريم")).toBe("ريم");
    expect(kashida("أم محمد")).toBe("أم محمد");
    expect(kashida("لى")).toBe("لى");
  });
});
