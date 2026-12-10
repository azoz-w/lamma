import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import * as storage from "@/lib/storage";
import { extFor } from "@/lib/bride-logic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });
  const photo = await db.photo.findUnique({ where: { id }, include: { wedding: true } });
  if (!photo || photo.wedding.brideId !== session.userId) return new Response("Not found", { status: 404 });

  const obj = await storage.get(photo.storageKey).catch(() => null);
  if (!obj) return new Response("Not found", { status: 404 });
  const type = photo.contentType || obj.contentType || "application/octet-stream";
  return new Response(new Uint8Array(obj.body), {
    headers: {
      "Content-Type": type,
      "Content-Length": String(obj.body.length),
      "Content-Disposition": `attachment; filename="photo-${photo.id}.${extFor(type, photo.storageKey)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
