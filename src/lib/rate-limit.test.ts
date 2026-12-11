import { describe, expect, it } from "vitest";
import { consume, ipFromHeaders, type HitStore } from "./rate-limit";

function memStore(): HitStore & { hits: Map<string, Date[]> } {
  const hits = new Map<string, Date[]>();
  return {
    hits,
    async count(k, since) {
      return (hits.get(k) ?? []).filter((d) => d >= since).length;
    },
    async oldest(k, since) {
      return (hits.get(k) ?? []).filter((d) => d >= since).sort((a, b) => +a - +b)[0] ?? null;
    },
    async add(k, at) {
      hits.set(k, [...(hits.get(k) ?? []), at]);
    },
  };
}

const MIN = 60_000;
const rules = [{ limit: 3, windowMs: 10 * MIN }, { limit: 5, windowMs: 60 * MIN }];
const t0 = new Date("2026-01-01T00:00:00Z");
const at = (m: number) => new Date(t0.getTime() + m * MIN);

describe("consume", () => {
  it("allows up to the limit then blocks with a retry time", async () => {
    const s = memStore();
    for (let i = 0; i < 3; i++) expect((await consume(s, [{ key: "a", rules }], at(i))).ok).toBe(true);
    const r = await consume(s, [{ key: "a", rules }], at(3));
    expect(r).toEqual({ ok: false, retryAfterMs: 7 * MIN });
  });
  it("does not record rejected attempts", async () => {
    const s = memStore();
    for (let i = 0; i < 6; i++) await consume(s, [{ key: "a", rules }], at(i));
    expect(s.hits.get("a")).toHaveLength(3);
  });
  it("allows again after the window passes, and enforces the longer window", async () => {
    const s = memStore();
    for (let i = 0; i < 3; i++) await consume(s, [{ key: "a", rules }], at(i));
    expect((await consume(s, [{ key: "a", rules }], at(11))).ok).toBe(true);
    expect((await consume(s, [{ key: "a", rules }], at(12))).ok).toBe(true);
    const r = await consume(s, [{ key: "a", rules }], at(23));
    expect(r.ok).toBe(false); // 5 hits within the hour
  });
  it("blocks if any key is over its limit and records nothing for the others", async () => {
    const s = memStore();
    for (let i = 0; i < 3; i++) await consume(s, [{ key: "phone", rules }], at(i));
    const r = await consume(s, [{ key: "ip", rules }, { key: "phone", rules }], at(4));
    expect(r.ok).toBe(false);
    expect(s.hits.get("ip")).toBeUndefined();
  });
  it("keys are independent", async () => {
    const s = memStore();
    for (let i = 0; i < 3; i++) await consume(s, [{ key: "a", rules }], at(i));
    expect((await consume(s, [{ key: "b", rules }], at(3))).ok).toBe(true);
  });
});

describe("ipFromHeaders", () => {
  const h = (o: Record<string, string>) => ({ get: (k: string) => o[k] ?? null });
  it("takes the first x-forwarded-for entry", () => {
    expect(ipFromHeaders(h({ "x-forwarded-for": "1.2.3.4, 10.0.0.1" }))).toBe("1.2.3.4");
  });
  it("falls back to x-real-ip then unknown", () => {
    expect(ipFromHeaders(h({ "x-real-ip": "5.6.7.8" }))).toBe("5.6.7.8");
    expect(ipFromHeaders(h({}))).toBe("unknown");
  });
});
