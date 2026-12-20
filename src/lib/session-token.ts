import { createHmac, timingSafeEqual } from "node:crypto";

/** Sliding idle window: a session unused for this long is dead. Shared with the daily cron cleanup. */
export const SESSION_TTL_DAYS = 90;
export const SESSION_TTL_MS = SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;
/** lastSeenAt is only rewritten when older than this, to avoid a write on every request. */
export const TOUCH_AFTER_MS = 10 * 60 * 1000;

const sign = (id: string, secret: string) => createHmac("sha256", secret).update(id).digest("base64url");

/** Cookie value: `<sessionId>.<hmac>`. */
export const signSessionId = (id: string, secret: string) => `${id}.${sign(id, secret)}`;

/** Returns the session id if the signature is valid, else null. */
export function verifySessionCookie(value: string | undefined, secret: string): string | null {
  if (!value) return null;
  const dot = value.lastIndexOf(".");
  if (dot < 1) return null;
  const id = value.slice(0, dot);
  const given = Buffer.from(value.slice(dot + 1));
  const expected = Buffer.from(sign(id, secret));
  return given.length === expected.length && timingSafeEqual(given, expected) ? id : null;
}

export type SessionRow = { revokedAt: Date | null; lastSeenAt: Date };

/** Sliding expiry: valid unless revoked or idle for more than SESSION_TTL_DAYS. */
export function evaluateSession(row: SessionRow | null, now = new Date()): "invalid" | "valid" | "touch" {
  if (!row || row.revokedAt) return "invalid";
  const idle = now.getTime() - row.lastSeenAt.getTime();
  if (idle > SESSION_TTL_MS) return "invalid";
  return idle > TOUCH_AFTER_MS ? "touch" : "valid";
}
