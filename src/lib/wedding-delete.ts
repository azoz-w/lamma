import { db } from "@/lib/db";
import * as storage from "@/lib/storage";
import { incomingKey } from "@/lib/uploads";

export type DeletionSummary = { photos: number; groups: number; members: number; views: number; bytes: number };

/** What deleting a wedding will remove (shown to the bride before she confirms). */
export async function summarizeWeddingDeletion(weddingId: string): Promise<DeletionSummary> {
  const [photos, groups, members, views, size] = await Promise.all([
    db.photo.count({ where: { weddingId } }),
    db.group.count({ where: { weddingId } }),
    db.membership.count({ where: { weddingId, role: "GUEST" } }),
    db.photoView.count({ where: { photo: { weddingId } } }),
    db.photo.aggregate({ where: { weddingId }, _sum: { bytes: true } }),
  ]);
  return { photos, groups, members, views, bytes: size._sum.bytes ?? 0 };
}

/**
 * PDPL erasure: deletes every stored object of the wedding (original, display, thumbnail, incoming; all
 * photo statuses), then the wedding row. Groups,
 * memberships, photos, shares and views go with it through the schema's cascades.
 * Objects first: if storage fails midway the DB rows still exist so the bride can retry.
 */
export async function deleteWedding(weddingId: string): Promise<{ objects: number }> {
  const photos = await db.photo.findMany({
    where: { weddingId },
    select: { id: true, storageKey: true, displayKey: true, thumbKey: true },
  });
  const keys = photos.flatMap((p) =>
    [p.storageKey, p.displayKey, p.thumbKey, incomingKey(weddingId, p.id)].filter((k): k is string => !!k),
  );
  // Errors propagate on purpose (unlike photo-storage's best-effort delete): erasure must not report
  // success while objects remain. Deleting a missing key is a no-op, so a retry is safe.
  for (const key of new Set(keys)) await storage.delete(key);
  await db.wedding.delete({ where: { id: weddingId } });
  return { objects: new Set(keys).size };
}
