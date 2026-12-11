import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { evaluateSession, signSessionId, verifySessionCookie } from "@/lib/session-token";

const COOKIE = "lamma_session";
// The cookie outlives the server-side sliding 30-day idle window; the Session row is the authority.
const COOKIE_MAX_AGE = 60 * 60 * 24 * 180;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET must be set (>= 16 chars)");
  return s;
}

export async function createSession(userId: string) {
  const userAgent = (await headers()).get("user-agent")?.slice(0, 300) ?? null;
  const row = await db.session.create({ data: { userId, userAgent } });
  (await cookies()).set(COOKIE, signSessionId(row.id, secret()), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}

/** Returns the signed-in user id (from a live, unrevoked DB session), or null. */
export async function getSession(): Promise<{ userId: string; sessionId: string } | null> {
  const id = verifySessionCookie((await cookies()).get(COOKIE)?.value, secret());
  if (!id) return null;
  const row = await db.session.findUnique({ where: { id } });
  const state = evaluateSession(row);
  if (!row || state === "invalid") return null;
  if (state === "touch") await db.session.update({ where: { id }, data: { lastSeenAt: new Date() } }).catch(() => {});
  return { userId: row.userId, sessionId: row.id };
}

/** Returns the signed-in User or redirects to /login?next=<nextPath>. */
export async function requireUser(nextPath = "/") {
  const session = await getSession();
  const user = session ? await db.user.findUnique({ where: { id: session.userId } }) : null;
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

/** Revokes the current session and clears the cookie. */
export async function destroySession() {
  const store = await cookies();
  const id = verifySessionCookie(store.get(COOKIE)?.value, secret());
  if (id) await db.session.updateMany({ where: { id, revokedAt: null }, data: { revokedAt: new Date() } });
  store.delete(COOKIE);
}

/** Revokes every live session of a user ("sign out everywhere"), including this one. */
export async function revokeAllSessions(userId: string) {
  await db.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
  (await cookies()).delete(COOKIE);
}
