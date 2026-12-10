import { NextResponse } from "next/server";
import { canViewPhoto } from "@/lib/authz";
import { db } from "@/lib/db";
import { toWatermarkedJpeg } from "@/lib/images";
import { maskPhone } from "@/lib/phone";
import { getSession } from "@/lib/session";
import * as storage from "@/lib/storage";
import { sg } from "@/lib/strings/setup-guest";

export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: sg.view.unauth }, { status: 401 });
  if (!(await canViewPhoto(id, session.userId))) {
    return NextResponse.json({ error: sg.view.forbidden }, { status: 404 });
  }
  const [photo, user] = await Promise.all([
    db.photo.findUnique({ where: { id } }),
    db.user.findUnique({ where: { id: session.userId } }),
  ]);
  if (!photo || !user) return NextResponse.json({ error: sg.view.forbidden }, { status: 404 });

  let original: Awaited<ReturnType<typeof storage.get>>;
  try {
    original = await storage.get(photo.storageKey);
  } catch {
    return NextResponse.json({ error: sg.view.forbidden }, { status: 404 });
  }
  const label = `${user.name ?? ""} · ${maskPhone(user.phone)}`;
  const jpeg = await toWatermarkedJpeg(original.body, label);
  await db.photoView.create({ data: { photoId: id, userId: user.id } });

  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "private, no-store",
      "Content-Disposition": "inline",
    },
  });
}
