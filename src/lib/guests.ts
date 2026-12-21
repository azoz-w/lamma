import { db } from "@/lib/db";
import { getGuestMembership } from "@/lib/authz";
import { deleteRemovedPhotoFiles, deleteUnapprovedPhotos } from "@/lib/photo-cleanup";

/**
 * Removes a guest from the wedding: her membership and her PENDING/UPLOADING photos (files and quota
 * included). APPROVED and REJECTED photos stay. Returns false if the membership is not a guest of this wedding.
 */
export async function removeGuest(weddingId: string, membershipId: string): Promise<boolean> {
  const m = await getGuestMembership(weddingId, membershipId);
  if (!m) return false;
  const removed = await db.$transaction(async (tx) => {
    const photos = await deleteUnapprovedPhotos(tx, weddingId, { uploaderId: m.userId }, ["PENDING", "UPLOADING"]);
    await tx.membership.deleteMany({ where: { id: m.id, weddingId, role: "GUEST" } });
    return photos;
  });
  await deleteRemovedPhotoFiles(weddingId, removed);
  return true;
}

/** Moves a guest to another group of the same wedding. False if either id belongs elsewhere (or is the bride). */
export async function moveGuest(weddingId: string, membershipId: string, groupId: string): Promise<boolean> {
  const [m, group] = await Promise.all([
    getGuestMembership(weddingId, membershipId),
    db.group.findFirst({ where: { id: groupId, weddingId }, select: { id: true } }),
  ]);
  if (!m || !group) return false;
  await db.membership.updateMany({ where: { id: m.id, weddingId, role: "GUEST" }, data: { groupId: group.id } });
  return true;
}