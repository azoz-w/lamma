import { NextResponse } from "next/server";
import { PhotoStatus, type Prisma } from "@prisma/client";
import { isCronAuthorized } from "@/lib/cron-auth";
import { db } from "@/lib/db";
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
      OR: [{ revokedAt: { not: null } }, { lastSeenAt: { lt: new Date(now - 30 * DAY) } }],
    },
  });
  const rateLimitHits = await db.rateLimitHit.deleteMany({ where: { createdAt: { lt: new Date(now - 2 * DAY) } } });

  // Uploads that never finished (status UPLOADING for over a day). The status is added by the
  // direct-upload work; skip cleanly while the enum does not have it yet.
  let stuckUploads: number | null = null;
  if (Object.values(PhotoStatus as Record<string, string>).includes("UPLOADING")) {
    const where = { status: "UPLOADING", createdAt: { lt: new Date(now - DAY) } } as unknown as Prisma.PhotoWhereInput;
    const stuck = await db.photo.findMany({ where, select: { id: true, storageKey: true } });
    for (const p of stuck) await deleteObject(p.storageKey).catch(() => {});
    stuckUploads = (await db.photo.deleteMany({ where: { id: { in: stuck.map((p) => p.id) } } })).count;
  }

  return NextResponse.json({ sessions: sessions.count, rateLimitHits: rateLimitHits.count, stuckUploads });
}
