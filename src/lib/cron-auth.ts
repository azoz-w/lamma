import { timingSafeEqual } from "node:crypto";

/** True when the Authorization header is exactly `Bearer <CRON_SECRET>` (Vercel Cron sends this). */
export function isCronAuthorized(authHeader: string | null, secret: string | undefined): boolean {
  if (!secret || secret.length < 16 || !authHeader) return false;
  const a = Buffer.from(authHeader);
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}
