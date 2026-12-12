import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * HMAC tokens for the local-disk storage driver's emulation of presigned URLs.
 * Dev only: production uses real S3/R2 presigned URLs.
 */
export type StorageTokenClaims = {
  method: "PUT" | "GET";
  key: string;
  exp: number; // unix seconds
  contentType?: string;
  contentLength?: number;
  downloadName?: string;
};

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET is not set");
  return s;
}

function payload(c: StorageTokenClaims): string {
  return JSON.stringify([c.method, c.key, c.exp, c.contentType ?? "", c.contentLength ?? -1, c.downloadName ?? ""]);
}

export function signStorageToken(c: StorageTokenClaims): string {
  return createHmac("sha256", secret()).update(payload(c)).digest("base64url");
}

/** True if `token` is a valid signature for exactly these claims and has not expired. */
export function verifyStorageToken(c: StorageTokenClaims, token: string, nowSec = Math.floor(Date.now() / 1000)): boolean {
  if (c.exp < nowSec) return false;
  const expected = Buffer.from(signStorageToken(c));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
