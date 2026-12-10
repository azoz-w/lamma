import { Readable } from "node:stream";
import { ZipArchive } from "archiver";
import { db } from "@/lib/db";
import { getWeddingForBride } from "@/lib/authz";
import { getSession } from "@/lib/session";
import * as storage from "@/lib/storage";
import { CATEGORY_FOLDER, extFor } from "@/lib/bride-logic";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });
  const wedding = await getWeddingForBride(slug, session.userId);
  if (!wedding) return new Response("Not found", { status: 404 });

  const photos = await db.photo.findMany({
    where: { weddingId: wedding.id, status: { not: "REJECTED" } },
    orderBy: { createdAt: "asc" },
    select: { id: true, category: true, storageKey: true, contentType: true },
  });

  // Images are already compressed: store, don't deflate.
  const archive = new ZipArchive({ store: true });

  // Feed entries one at a time so only one original is in memory at once.
  (async () => {
    const counters: Record<string, number> = {};
    for (const p of photos) {
      try {
        const obj = await storage.get(p.storageKey);
        const folder = CATEGORY_FOLDER[p.category];
        counters[folder] = (counters[folder] ?? 0) + 1;
        const name = `${folder}/${String(counters[folder]).padStart(4, "0")}.${extFor(p.contentType, p.storageKey)}`;
        const done = new Promise<void>((resolve) => archive.once("entry", () => resolve()));
        archive.append(obj.body, { name });
        await done;
      } catch (err) {
        console.error("zip: skipping", p.id, err);
      }
    }
    await archive.finalize();
  })().catch((err) => archive.destroy(err instanceof Error ? err : new Error(String(err))));

  return new Response(Readable.toWeb(archive) as ReadableStream, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="lamma-${slug}.zip"`,
      "Cache-Control": "private, no-store",
    },
  });
}
