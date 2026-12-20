import { describe, expect, it } from "vitest";
import { CODE_TTL_MS, MAX_ATTEMPTS, generateCode, hashCode, issueCode, verifyCode, type OtpCodeStore, type OtpRow } from "./otp-codes";

const SECRET = "s".repeat(32);
const PHONE = "+966500000001";

function memoryStore() {
  const rows: (OtpRow & { phone: string })[] = [];
  let n = 0;
  const store: OtpCodeStore = {
    async issue(phone, codeHash, _c, expiresAt) {
      for (const r of rows) if (r.phone === phone && !r.consumedAt) r.consumedAt = new Date();
      rows.push({ id: String(++n), phone, codeHash, expiresAt, attempts: 0, consumedAt: null });
      return String(n);
    },
    async latest(phone) {
      return [...rows].reverse().find((r) => r.phone === phone) ?? null;
    },
    async addAttempt(id) {
      const r = rows.find((x) => x.id === id)!;
      if (r.consumedAt || r.attempts >= MAX_ATTEMPTS) return false;
      r.attempts++;
      return true;
    },
    async consume(id) {
      const r = rows.find((x) => x.id === id)!;
      if (r.consumedAt) return false;
      r.consumedAt = new Date();
      return true;
    },
    async invalidate(id) {
      rows.find((x) => x.id === id)!.consumedAt = new Date();
    },
  };
  return { store, rows };
}

describe("own one-time codes", () => {
  it("generates 6 digits and stores only a hash", async () => {
    expect(generateCode()).toMatch(/^\d{6}$/);
    const { store, rows } = memoryStore();
    const { code } = await issueCode(PHONE, "whatsapp", store, new Date(), SECRET);
    expect(rows[0].codeHash).toBe(hashCode(PHONE, code, SECRET));
    expect(rows[0].codeHash).not.toContain(code);
  });
  it("verifies once, then rejects reuse", async () => {
    const { store } = memoryStore();
    const { code } = await issueCode(PHONE, "whatsapp", store, new Date(), SECRET);
    expect(await verifyCode(PHONE, code, store, new Date(), SECRET)).toBe(true);
    expect(await verifyCode(PHONE, code, store, new Date(), SECRET)).toBe(false);
  });
  it("rejects a wrong code and a code for another phone", async () => {
    const { store } = memoryStore();
    const { code } = await issueCode(PHONE, "whatsapp", store, new Date(), SECRET);
    const wrong = code === "000000" ? "000001" : "000000";
    expect(await verifyCode(PHONE, wrong, store, new Date(), SECRET)).toBe(false);
    expect(await verifyCode("+966500000002", code, store, new Date(), SECRET)).toBe(false);
  });
  it("expires after 10 minutes", async () => {
    const { store } = memoryStore();
    const t0 = new Date("2026-01-01T00:00:00Z");
    const { code } = await issueCode(PHONE, "sms", store, t0, SECRET);
    expect(await verifyCode(PHONE, code, store, new Date(t0.getTime() + CODE_TTL_MS + 1), SECRET)).toBe(false);
    const again = await issueCode(PHONE, "sms", store, t0, SECRET);
    expect(await verifyCode(PHONE, again.code, store, new Date(t0.getTime() + CODE_TTL_MS - 1), SECRET)).toBe(true);
  });
  it("locks the code after 5 wrong attempts, even for the right code", async () => {
    const { store } = memoryStore();
    const { code } = await issueCode(PHONE, "whatsapp", store, new Date(), SECRET);
    const wrong = code === "111111" ? "222222" : "111111";
    for (let i = 0; i < MAX_ATTEMPTS; i++) expect(await verifyCode(PHONE, wrong, store, new Date(), SECRET)).toBe(false);
    expect(await verifyCode(PHONE, code, store, new Date(), SECRET)).toBe(false);
  });
  it("a new code invalidates the earlier one", async () => {
    const { store } = memoryStore();
    const first = await issueCode(PHONE, "whatsapp", store, new Date(), SECRET);
    const second = await issueCode(PHONE, "whatsapp", store, new Date(), SECRET);
    if (first.code !== second.code) expect(await verifyCode(PHONE, first.code, store, new Date(), SECRET)).toBe(false);
    expect(await verifyCode(PHONE, second.code, store, new Date(), SECRET)).toBe(true);
  });
});
