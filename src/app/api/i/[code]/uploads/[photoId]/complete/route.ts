import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import * as storage from "@/lib/storage";
import { sg } from "@/lib/strings/setup-guest";
import { authorizeUpload } from "@/lib/upload-auth";
import {
  UploadRejected,
  checkIncomingSize,
  displayKeyFor,
  originalKey,
  processIncoming,
  thumbKeyFor,
  type CompleteRejection,
} from "@/lib/uploads";

export const runtime = "nodejs";
export const maxDuration = 60;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const REJECT: Record<CompleteRejection, [string, number]> = {
  missing: [sg.upload.errMissing, 409],
  size: [sg.upload.errSize, 413],
  type: [sg.upload.errType, 415],
  undecodable: [sg.upload.errUndecodable, 415],
};

/** Step 2: the bytes are in storage; sanitise, derive display + thumb, and submit for review. */
export async function POST(_req: Request, { params }: { params: Promise<{ code: string; photoId: string }> }) {
  const { code, photoId } = await params;
  const auth = await authorizeUpload(code);
  if (!auth.ok) return fail(auth.error, auth.status);
  const { user, membership } = auth;

  const photo = await db.photo.findFirst({
    where: { id: photoId, uploaderId: user.id, weddingId: membership.weddingId },
  });
  if (!photo) return fail(sg.upload.errFile, 404);
  if (photo.status === "PENDING") return NextResponse.json({ id: photo.id }); // already completed
  if (photo.status !== "UPLOADING") return fail(sg.upload.errFile, 409);

  const incoming = photo.storageKey;
  const reject = async (reason: CompleteRejection) => {
    await storage.delete(incoming).catch(() => undefined);
    await db.photo.deleteMany({ where: { id: photo.id, status: "UPLOADING" } });
    const [msg, status] = REJECT[reason];
    return fail(msg, status);
  };

  try {
    checkIncomingSize(await storage.size(incoming), photo.bytes);
    const raw = (await storage.get(incoming)).body;
    const out = await processIncoming(raw);

    const wId = photo.weddingId;
    const keys = { original: originalKey(wId, photo.id), display: displayKeyFor(wId, photo.id), thumb: thumbKeyFor(wId, photo.id) };
    await Promise.all([
      storage.put(keys.original, out.original, out.originalType),
      storage.put(keys.display, out.display, "image/jpeg"),
      storage.put(keys.thumb, out.thumb, "image/jpeg"),
    ]);

    const ok = await db
      .$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Wedding" WHERE id = ${wId} FOR UPDATE`;
        const w = await tx.wedding.findUniqueOrThrow({ where: { id: wId } });
        if (w.storageUsedBytes + BigInt(out.original.length) > w.storageLimitBytes) return false;
        const r = await tx.photo.updateMany({
          where: { id: photo.id, status: "UPLOADING" },
          data: {
            status: "PENDING",
            storageKey: keys.original,
            displayKey: keys.display,
            thumbKey: keys.thumb,
            contentType: out.originalType,
            bytes: out.original.length,
            width: out.width,
            height: out.height,
          },
        });
        if (r.count === 0) return false;
        await tx.wedding.update({ where: { id: wId }, data: { storageUsedBytes: { increment: out.original.length } } });
        return true;
      })
      .catch(async (e) => {
        await Promise.all(Object.values(keys).map((k) => storage.delete(k).catch(() => undefined)));
        throw e;
      });
    if (!ok) {
      await Promise.all(Object.values(keys).map((k) => storage.delete(k).catch(() => undefined)));
      return await reject("size").then(() => fail(sg.upload.errFull, 507));
    }
    await storage.delete(incoming).catch(() => undefined);
    return NextResponse.json({ id: photo.id }, { status: 201 });
  } catch (e) {
    if (e instanceof UploadRejected) return reject(e.reason);
    console.error("upload complete failed", photo.id, e);
    return fail(sg.upload.failed, 500);
  }
}
