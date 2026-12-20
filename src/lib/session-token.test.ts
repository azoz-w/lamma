import { describe, expect, it } from "vitest";
import { evaluateSession, signSessionId, verifySessionCookie, SESSION_TTL_MS } from "./session-token";

const secret = "a-secret-of-sufficient-length";
const now = new Date("2026-06-01T00:00:00Z");
const ago = (ms: number) => new Date(now.getTime() - ms);

describe("session cookie signing", () => {
  it("round-trips", () => {
    expect(verifySessionCookie(signSessionId("abc123", secret), secret)).toBe("abc123");
  });
  it("rejects tampering, wrong secret and junk", () => {
    const c = signSessionId("abc123", secret);
    expect(verifySessionCookie("other" + c.slice(6), secret)).toBeNull();
    expect(verifySessionCookie(c, "different-secret-value")).toBeNull();
    expect(verifySessionCookie(undefined, secret)).toBeNull();
    expect(verifySessionCookie("nodot", secret)).toBeNull();
  });
});

describe("evaluateSession", () => {
  it("rejects missing and revoked sessions", () => {
    expect(evaluateSession(null, now)).toBe("invalid");
    expect(evaluateSession({ revokedAt: ago(1), lastSeenAt: ago(1) }, now)).toBe("invalid");
  });
  it("accepts a fresh session without touching", () => {
    expect(evaluateSession({ revokedAt: null, lastSeenAt: ago(1000) }, now)).toBe("valid");
  });
  it("slides: touches an older active session, expires after SESSION_TTL_DAYS idle days", () => {
    expect(evaluateSession({ revokedAt: null, lastSeenAt: ago(60 * 60 * 1000) }, now)).toBe("touch");
    expect(evaluateSession({ revokedAt: null, lastSeenAt: ago(SESSION_TTL_MS - 1000) }, now)).toBe("touch");
    expect(evaluateSession({ revokedAt: null, lastSeenAt: ago(SESSION_TTL_MS + 1000) }, now)).toBe("invalid");
  });
});
