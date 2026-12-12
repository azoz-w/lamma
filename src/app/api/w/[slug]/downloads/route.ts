import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getWeddingForBride } from "@/lib/authz";
import { CATEGORY_FOLDER, extFor } from "@/lib/bride-logic";
import { getSession } from "@/lib/session";
import * as storage from "@/lib/storage";

export const dynamic = "force-dynamic";

/** Bride only: her approved photos as {name, url} (presigned GET, 1 hour) for a browser-built zip. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const wedding = await getWeddingForBride(slug, session.userId);
  if (!wedding) return NextResponse.json({ error: "not found" }, { status: 404 });

  const photos = await db.photo.findMany({
    where: { weddingId: wedding.id, status: "APPROVED" },
    orderBy: { createdAt: "asc" },
    select: { id: true, category: true, storageKey: true, contentType: true, bytes: true },
  });
  const counters: Record<string, number> = {};
  const files = await Promise.all(
    photos.map(async (p) => {
      const folder = CATEGORY_FOLDER[p.category];
      counters[folder] = (counters[folder] ?? 0) + 1;
      const name = `${folder}/${String(counters[folder]).padStart(4, "0")}.${extFor(p.contentType, p.storageKey)}`;
      return { name, url: await storage.presignGet(p.storageKey, { expiresSec: 3600 }), bytes: p.bytes };
    }),
  );
  return NextResponse.json({ files }, { headers: { "Cache-Control": "private, no-store" } });
}
