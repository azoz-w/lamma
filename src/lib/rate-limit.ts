import { headers } from "next/headers";
import { db } from "@/lib/db";

export type Rule = { limit: number; windowMs: number };

/** Storage of hits, kept behind an interface so the logic is testable without a database. */
export interface HitStore {
  count(key: string, since: Date): Promise<number>;
  /** Oldest hit at or after `since`, used to tell the user when to retry. */
  oldest(key: string, since: Date): Promise<Date | null>;
  add(key: string, at: Date): Promise<void>;
}

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const LIMITS = {
  sendPhone: [{ limit: 3, windowMs: 10 * MIN }, { limit: 10, windowMs: DAY }],
  sendIp: [{ limit: 20, windowMs: HOUR }, { limit: 60, windowMs: DAY }],
  verifyPhone: [{ limit: 5, windowMs: 10 * MIN }, { limit: 20, windowMs: DAY }],
  verifyIp: [{ limit: 30, windowMs: 10 * MIN }, { limit: 100, windowMs: DAY }],
  feedback: [{ limit: 5, windowMs: HOUR }],
} satisfies Record<string, Rule[]>;

export type LimitResult = { ok: true } | { ok: false; retryAfterMs: number };

/**
 * Checks every (key, rules) pair; if all are under their limits, records one hit on each key.
 * Rejected attempts are not recorded, so a blocked client does not extend its own block.
 */
export async function consume(
  store: HitStore,
  checks: { key: string; rules: Rule[] }[],
  now = new Date(),
): Promise<LimitResult> {
  let retryAfterMs = 0;
  for (const { key, rules } of checks) {
    for (const rule of rules) {
      const since = new Date(now.getTime() - rule.windowMs);
      if ((await store.count(key, since)) >= rule.limit) {
        const oldest = await store.oldest(key, since);
        const wait = oldest ? oldest.getTime() + rule.windowMs - now.getTime() : rule.windowMs;
        retryAfterMs = Math.max(retryAfterMs, wait);
      }
    }
  }
  if (retryAfterMs > 0) return { ok: false, retryAfterMs };
  for (const { key } of checks) await store.add(key, now);
  return { ok: true };
}

export const dbHitStore: HitStore = {
  count: (key, since) => db.rateLimitHit.count({ where: { key, createdAt: { gte: since } } }),
  async oldest(key, since) {
    const r = await db.rateLimitHit.findFirst({
      where: { key, createdAt: { gte: since } },
      orderBy: { createdAt: "asc" },
    });
    return r?.createdAt ?? null;
  },
  async add(key, at) {
    await db.rateLimitHit.create({ data: { key, createdAt: at } });
    // Opportunistic cleanup of rows older than the longest window.
    if (Math.random() < 0.02) await db.rateLimitHit.deleteMany({ where: { createdAt: { lt: new Date(at.getTime() - 2 * DAY) } } });
  },
};

/** First entry of x-forwarded-for, else x-real-ip, else "unknown". */
export function ipFromHeaders(h: Pick<Headers, "get">): string {
  const xff = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return xff || h.get("x-real-ip")?.trim() || "unknown";
}

export async function getClientIp(): Promise<string> {
  return ipFromHeaders(await headers());
}

export async function limitOtp(kind: "send" | "verify", phone: string): Promise<LimitResult> {
  const ip = await getClientIp();
  const p = kind === "send" ? LIMITS.sendPhone : LIMITS.verifyPhone;
  const i = kind === "send" ? LIMITS.sendIp : LIMITS.verifyIp;
  return consume(dbHitStore, [
    { key: `otp:${kind}:phone:${phone}`, rules: p },
    { key: `otp:${kind}:ip:${ip}`, rules: i },
  ]);
}

/** Feedback form: about 5 per hour per signed-in user, or per IP when signed out. */
export async function limitFeedback(userId: string | null): Promise<LimitResult> {
  const who = userId ? `user:${userId}` : `ip:${await getClientIp()}`;
  return consume(dbHitStore, [{ key: `feedback:${who}`, rules: LIMITS.feedback }]);
}