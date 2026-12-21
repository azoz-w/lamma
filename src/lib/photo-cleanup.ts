import type { Prisma } from "@prisma/client";
import { deletePhotoObjects } from "@/lib/photo-storage";
import * as storage from "@/lib/storage";
import { incomingKey } from "@/lib/uploads";

export type UnapprovedStatus = "UPLOADING" | "PENDING";
export type RemovedPhoto = { id: string; bytes: number; storageKey: string; displayKey: string | null; thumbKey: string | null };

/**
 * Deletes a guest's not-yet-approved photos (rows) and gives their bytes back to the wedding's storage
 * quota, inside the caller's transaction. A photo the bride acted on meanwhile is skipped (and not counted).
 * Call `deleteRemovedPhotoFiles` with the result after the transaction commits.
 */
export async function deleteUnapprovedPhotos(
  tx: Prisma.TransactionClient,
  weddingId: string,
  filter: { uploaderId: string; id?: string },
  statuses: UnapprovedStatus[],
): Promise<RemovedPhoto[]> {
  const candidates = await tx.photo.findMany({
    where: { weddingId, uploaderId: filter.uploaderId, ...(filter.id ? { id: filter.id } : {}), status: { in: statuses } },
    select: { id: true, bytes: true, storageKey: true, displayKey: true, thumbKey: true },
  });
  const removed: RemovedPhoto[] = [];
  for (const p of candidates) {
    const r = await tx.photo.deleteMany({ where: { id: p.id, status: { in: statuses } } });
    if (r.count > 0) removed.push(p);
  }
  const bytes = removed.reduce((sum, p) => sum + p.bytes, 0);
  if (bytes > 0) await tx.wedding.update({ where: { id: weddingId }, data: { storageUsedBytes: { decrement: bytes } } });
  return removed;
}

/** Best-effort removal of the stored objects (original, display, thumbnail, unfinished upload) of deleted photos. */
export async function deleteRemovedPhotoFiles(weddingId: string, photos: RemovedPhoto[]): Promise<void> {
  await Promise.all(
    photos.map(async (p) => {
      await deletePhotoObjects(p);
      await storage.delete(incomingKey(weddingId, p.id)).catch(() => {});
    }),
  );
}