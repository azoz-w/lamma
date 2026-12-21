/** Where people land after signing in when no (valid) `next` was given. */
export const DEFAULT_NEXT = "/me";

/** True for same-origin relative paths only (no scheme, no protocol-relative, no control characters). */
export function isSafePath(next: unknown): next is string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") && !/[\r\n]/.test(next);
}

/** Only allow same-origin relative paths as post-login redirect targets. */
export function safeNext(next: unknown): string {
  return isSafePath(next) ? next : DEFAULT_NEXT;
}