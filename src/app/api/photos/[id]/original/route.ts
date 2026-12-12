import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import * as storage from "@/lib/storage";
import { extFor } from "@/lib/bride-logic";

export const dynamic = "force-dynamic";

/** Bride only: 302 to a short-lived presigned GET, so the bytes never pass through a function. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });
  const photo = await db.photo.findUnique({ where: { id }, include: { wedding: true } });
  if (!photo || photo.wedding.brideId !== session.userId || photo.status === "UPLOADING") {
    return new Response("Not found", { status: 404 });
  }
  const name = `photo-${photo.id}.${extFor(photo.contentType, photo.storageKey)}`;
  const url = await storage.presignGet(photo.storageKey, { downloadName: name, expiresSec: 300 });
  return new Response(null, {
    status: 302,
    headers: { Location: url, "Cache-Control": "private, no-store" },
  });
}
