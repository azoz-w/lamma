import { NextResponse } from "next/server";
import { isCronAuthorized } from "@/lib/cron-auth";
import { db } from "@/lib/db";
import { SESSION_TTL_MS } from "@/lib/session-token";
import { delete as deleteObject } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DAY = 86_400_000;

/** Daily housekeeping, called by Vercel Cron (see vercel.json). */
export async function GET(req: Request) {
  if (!isCronAuthorized(req.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const now = Date.now();

  const sessions = await db.session.deleteMany({
    where: {
      OR: [{ revokedAt: { not: null } }, { lastSeenAt: { lt: new Date(now - SESSION_TTL_MS) } }],
    },
  });
  const rateLimitHits = await db.rateLimitHit.deleteMany({ where: { createdAt: { lt: new Date(now - 2 * DAY) } } });
  const otpCodes = await db.otpCode.deleteMany({ where: { createdAt: { lt: new Date(now - DAY) } } });

  // Uploads that never finished. Reservations are counted from UPLOADING rows, not from
  // storageUsedBytes, so deleting the rows releases the quota.
  const where = { status: "UPLOADING" as const, createdAt: { lt: new Date(now - DAY) } };
  const stuck = await db.photo.findMany({ where, select: { id: true, storageKey: true } });
  for (const p of stuck) await deleteObject(p.storageKey).catch(() => {});
  const stuckUploads = (
    await db.photo.deleteMany({ where: { id: { in: stuck.map((p) => p.id) }, status: "UPLOADING" } })
  ).count;

  return NextResponse.json({ sessions: sessions.count, rateLimitHits: rateLimitHits.count, otpCodes: otpCodes.count, stuckUploads });
}
