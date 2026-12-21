import { describe, expect, it } from "vitest";
import { FEEDBACK_MAX, feedbackPath, feedbackSchema } from "./feedback-logic";

describe("feedbackPath", () => {
  it("keeps safe short paths", () => expect(feedbackPath("/w/abc/review")).toBe("/w/abc/review"));
  it("falls back to / for anything else", () => {
    for (const v of [undefined, "https://x.com", "//x.com", "x", "/" + "a".repeat(250)]) expect(feedbackPath(v)).toBe("/");
  });
});

describe("feedbackSchema", () => {
  it("trims and accepts up to the limit", () => {
    expect(feedbackSchema.parse({ text: "  مرحبا " }).text).toBe("مرحبا");
    expect(feedbackSchema.safeParse({ text: "a".repeat(FEEDBACK_MAX) }).success).toBe(true);
  });
  it("rejects empty and too long", () => {
    expect(feedbackSchema.safeParse({ text: "   " }).success).toBe(false);
    expect(feedbackSchema.safeParse({ text: "a".repeat(FEEDBACK_MAX + 1) }).success).toBe(false);
  });
});