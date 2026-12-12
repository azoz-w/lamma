import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import * as storage from "@/lib/storage";
import { sg } from "@/lib/strings/setup-guest";
import { authorizeUpload } from "@/lib/upload-auth";
import { parseCategory, validateUpload } from "@/lib/upload-validate";
import { PRESIGN_TTL_SEC, RESERVATION_TTL_MS, fitsQuota, incomingKey } from "@/lib/uploads";

export const runtime = "nodejs";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const MSG = { type: sg.upload.errType, size: sg.upload.errSize, empty: sg.upload.errFile, full: sg.upload.errFull };
const Body = z.object({ category: z.string(), contentType: z.string(), size: z.number().int() });

/** Step 1: validate, reserve quota, and hand the browser a presigned PUT URL. */
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const auth = await authorizeUpload(code);
  if (!auth.ok) return fail(auth.error, auth.status);
  const { user, membership } = auth;

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(sg.upload.errFile, 400);
  const category = parseCategory(parsed.data.category);
  if (!category) return fail(sg.upload.errCategory, 400);
  const contentType = parsed.data.contentType.toLowerCase();
  const typeErr = validateUpload({ type: contentType, size: parsed.data.size });
  if (typeErr) return fail(MSG[typeErr], typeErr === "size" ? 413 : typeErr === "type" ? 415 : 400);

  const weddingId = membership.weddingId;
  const staleBefore = new Date(Date.now() - RESERVATION_TTL_MS);
  const id = randomBytes(12).toString("hex");
  const key = incomingKey(weddingId, id);

  // Serialise reservations per wedding so concurrent uploads can't overshoot the limit.
  const result = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Wedding" WHERE id = ${weddingId} FOR UPDATE`;
    const wedding = await tx.wedding.findUniqueOrThrow({ where: { id: weddingId } });
    const reserved = await tx.photo.aggregate({
      where: { weddingId, status: "UPLOADING", createdAt: { gt: staleBefore } },
      _sum: { bytes: true },
    });
    if (
      !fitsQuota({
        used: wedding.storageUsedBytes,
        reserved: reserved._sum.bytes ?? 0,
        size: parsed.data.size,
        limit: wedding.storageLimitBytes,
      })
    ) {
      return null;
    }
    await tx.photo.create({
      data: {
        id,
        weddingId,
        uploaderId: user.id,
        category,
        status: "UPLOADING",
        storageKey: key,
        contentType,
        bytes: parsed.data.size,
        width: 0,
        height: 0,
      },
    });
    return true;
  });
  if (!result) return fail(sg.upload.errFull, 507);

  // Abandoned reservations: drop the rows (and any stray object) older than the TTL.
  void db.photo
    .findMany({ where: { weddingId, status: "UPLOADING", createdAt: { lt: staleBefore } }, select: { id: true, storageKey: true } })
    .then(async (stale) => {
      await Promise.all(stale.map((s) => storage.delete(s.storageKey).catch(() => undefined)));
      await db.photo.deleteMany({ where: { id: { in: stale.map((s) => s.id) }, status: "UPLOADING" } });
    })
    .catch(() => undefined);

  const put = await storage.presignPut(key, contentType, parsed.data.size, PRESIGN_TTL_SEC);
  return NextResponse.json({ id, url: put.url, headers: put.headers }, { status: 201 });
}
