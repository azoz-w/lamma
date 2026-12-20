import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { sessionSecret } from "@/lib/env";
import type { OtpChannel } from "@/lib/otp";

export const CODE_TTL_MS = 10 * 60 * 1000;
export const MAX_ATTEMPTS = 5;

export type OtpRow = { id: string; codeHash: string; expiresAt: Date; attempts: number; consumedAt: Date | null };

/** Storage kept behind an interface so the logic is testable without a database. */
export interface OtpCodeStore {
  /** Invalidates every earlier live code for `phone`, then stores the new one. Returns its id. */
  issue(phone: string, codeHash: string, channel: OtpChannel, expiresAt: Date): Promise<string>;
  latest(phone: string): Promise<OtpRow | null>;
  /** Atomically bumps attempts; false if the row is consumed or already at the limit. */
  addAttempt(id: string): Promise<boolean>;
  /** Atomically marks consumed; false if somebody else did first. */
  consume(id: string): Promise<boolean>;
  invalidate(id: string): Promise<void>;
}

export const dbOtpCodeStore: OtpCodeStore = {
  async issue(phone, codeHash, channel, expiresAt) {
    const [, row] = await db.$transaction([
      db.otpCode.updateMany({ where: { phone, consumedAt: null }, data: { consumedAt: new Date() } }),
      db.otpCode.create({ data: { phone, codeHash, channel, expiresAt } }),
    ]);
    return row.id;
  },
  async latest(phone) {
    return db.otpCode.findFirst({ where: { phone }, orderBy: { createdAt: "desc" } });
  },
  async addAttempt(id) {
    const r = await db.otpCode.updateMany({
      where: { id, consumedAt: null, attempts: { lt: MAX_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    });
    return r.count === 1;
  },
  async consume(id) {
    const r = await db.otpCode.updateMany({ where: { id, consumedAt: null }, data: { consumedAt: new Date() } });
    return r.count === 1;
  },
  async invalidate(id) {
    await db.otpCode.updateMany({ where: { id, consumedAt: null }, data: { consumedAt: new Date() } });
  },
};

export const hashCode = (phone: string, code: string, secret: string) =>
  createHmac("sha256", secret).update(`${phone}:${code}`).digest("hex");

export const generateCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

/** Creates and stores a fresh code (invalidating earlier ones). Returns the plain code and its row id. */
export async function issueCode(
  phone: string,
  channel: OtpChannel,
  store: OtpCodeStore = dbOtpCodeStore,
  now = new Date(),
  secret: string = sessionSecret(),
) {
  const code = generateCode();
  const id = await store.issue(phone, hashCode(phone, code, secret), channel, new Date(now.getTime() + CODE_TTL_MS));
  return { code, id };
}

/** Single-use, expiring, max 5 wrong attempts per code, constant-time comparison. */
export async function verifyCode(
  phone: string,
  code: string,
  store: OtpCodeStore = dbOtpCodeStore,
  now = new Date(),
  secret: string = sessionSecret(),
): Promise<boolean> {
  const row = await store.latest(phone);
  if (!row || row.consumedAt || row.expiresAt <= now || row.attempts >= MAX_ATTEMPTS) return false;
  if (!(await store.addAttempt(row.id))) return false;
  const given = Buffer.from(hashCode(phone, code, secret));
  const expected = Buffer.from(row.codeHash);
  const match = given.length === expected.length && timingSafeEqual(given, expected);
  return match && (await store.consume(row.id));
}
