import { NextResponse } from "next/server";
import { canViewPhoto } from "@/lib/authz";
import { db } from "@/lib/db";
import { DISPLAY_MAX_WIDTH, THUMB_MAX_WIDTH, toResizedJpeg, toWatermarkedJpeg } from "@/lib/images";
import { maskPhone } from "@/lib/phone";
import { getSession } from "@/lib/session";
import * as storage from "@/lib/storage";
import { sg } from "@/lib/strings/setup-guest";
import { displayKeyFor, thumbKeyFor } from "@/lib/uploads";

export const runtime = "nodejs";

/** Watermarked display copy (default) or thumbnail (`?size=thumb`). Only full views are logged. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const thumb = new URL(req.url).searchParams.get("size") === "thumb";
  const session = await getSession();
  if (!session) return NextResponse.json({ error: sg.view.unauth }, { status: 401 });
  if (!(await canViewPhoto(id, session.userId))) {
    return NextResponse.json({ error: sg.view.forbidden }, { status: 404 });
  }
  const [photo, user] = await Promise.all([
    db.photo.findUnique({ where: { id } }),
    db.user.findUnique({ where: { id: session.userId } }),
  ]);
  if (!photo || !user || photo.status === "UPLOADING") {
    return NextResponse.json({ error: sg.view.forbidden }, { status: 404 });
  }

  let source: Buffer;
  try {
    const key = thumb ? photo.thumbKey : photo.displayKey;
    if (key) {
      source = (await storage.get(key)).body;
    } else {
      // Photos stored before direct uploads: derive both copies from the original and backfill.
      const original = (await storage.get(photo.storageKey)).body;
      const [display, small] = await Promise.all([
        toResizedJpeg(original, DISPLAY_MAX_WIDTH, 85),
        toResizedJpeg(original, THUMB_MAX_WIDTH, 80),
      ]);
      const dk = displayKeyFor(photo.weddingId, photo.id);
      const tk = thumbKeyFor(photo.weddingId, photo.id);
      await Promise.all([storage.put(dk, display, "image/jpeg"), storage.put(tk, small, "image/jpeg")]);
      await db.photo.update({ where: { id }, data: { displayKey: dk, thumbKey: tk } });
      source = thumb ? small : display;
    }
  } catch {
    return NextResponse.json({ error: sg.view.forbidden }, { status: 404 });
  }

  const label = `${user.name ?? ""} · ${maskPhone(user.phone)}`;
  const jpeg = await toWatermarkedJpeg(source, label, thumb ? THUMB_MAX_WIDTH : DISPLAY_MAX_WIDTH);
  if (!thumb) await db.photoView.create({ data: { photoId: id, userId: user.id } });

  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, no-store",
      "Content-Disposition": "inline",
    },
  });
}
