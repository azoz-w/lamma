import { randomBytes } from "node:crypto";

/** Short random lowercase alphanumeric code (not guessable, URL safe). */
export function shortCode(bytes = 5): string {
  return randomBytes(bytes).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "x");
}

/** One month after the wedding date. */
export function albumExpiry(date: Date): Date {
  const d = new Date(date.getTime());
  d.setUTCMonth(d.getUTCMonth() + 1);
  return d;
}
