import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getMembershipByInviteCode } from "@/lib/authz";
import { UnsupportedImageError, sanitizeOriginal } from "@/lib/images";
import { hasCurrentConsent } from "@/lib/consent";
import { getSession } from "@/lib/session";
import * as storage from "@/lib/storage";
import { sg } from "@/lib/strings/setup-guest";
import { parseCategory, validateUpload } from "@/lib/upload-validate";

export const runtime = "nodejs";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const MSG = { type: sg.upload.errType, size: sg.upload.errSize, empty: sg.upload.errFile, full: sg.upload.errFull };

export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const session = await getSession();
  if (!session) return fail(sg.upload.errAuth, 401);
  const user = await db.user.findUnique({ where: { id: session.userId } });
  if (!user || !hasCurrentConsent(user)) return fail(sg.upload.errConsent, 403);
  const membership = await getMembershipByInviteCode(code, session.userId);
  if (!membership) return fail(sg.upload.errMember, 403);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(sg.upload.errFile, 400);
  }
  const file = form.get("file");
  if (!(file instanceof File)) return fail(sg.upload.errFile, 400);
  const category = parseCategory(form.get("category"));
  if (!category) return fail(sg.upload.errCategory, 400);

  // Fresh counters (the membership include may be stale under concurrent uploads).
  const wedding = await db.wedding.findUniqueOrThrow({ where: { id: membership.weddingId } });
  const err = validateUpload(file, { used: wedding.storageUsedBytes, limit: wedding.storageLimitBytes });
  if (err) return fail(MSG[err], err === "full" ? 507 : err === "size" ? 413 : 415);

  let buffer: Buffer;
  let meta;
  try {
    // Strip EXIF/GPS before the original is stored (see sanitizeOriginal).
    meta = await sanitizeOriginal(Buffer.from(await file.arrayBuffer()));
    buffer = meta.buffer;
  } catch (e) {
    if (e instanceof UnsupportedImageError) return fail(e.message, 415);
    throw e;
  }

  const id = randomBytes(12).toString("hex");
  const key = `weddings/${wedding.id}/originals/${id}`;
  await storage.put(key, buffer, meta.contentType);

  const photo = await db
    .$transaction(async (tx) => {
      const w = await tx.wedding.findUniqueOrThrow({ where: { id: wedding.id } });
      if (w.storageUsedBytes + BigInt(buffer.length) > w.storageLimitBytes) throw new Error("FULL");
      await tx.wedding.update({
        where: { id: wedding.id },
        data: { storageUsedBytes: { increment: buffer.length } },
      });
      return tx.photo.create({
        data: {
          id,
          weddingId: wedding.id,
          uploaderId: session.userId,
          category,
          status: "PENDING",
          storageKey: key,
          contentType: meta.contentType,
          bytes: buffer.length,
          width: meta.width,
          height: meta.height,
        },
      });
    })
    .catch(async (e) => {
      await storage.delete(key).catch(() => {});
      if (e instanceof Error && e.message === "FULL") return null;
      throw e;
    });
  if (!photo) return fail(sg.upload.errFull, 507);
  return NextResponse.json({ id: photo.id }, { status: 201 });
}
