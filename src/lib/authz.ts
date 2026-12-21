import { db } from "@/lib/db";

export type PhotoAccessInput = {
  status: "UPLOADING" | "PENDING" | "APPROVED" | "REJECTED";
  sharedGroupIds: string[];
  wedding: { brideId: string; albumExpiresAt: Date };
};

/**
 * Pure rule: bride always; a guest only if the photo is APPROVED, shared with her group,
 * and the album has not expired.
 */
export function canViewPhotoRule(
  photo: PhotoAccessInput,
  userId: string,
  membershipGroupId: string | null,
  now: Date = new Date(),
): boolean {
  if (photo.wedding.brideId === userId) return true;
  if (!membershipGroupId) return false;
  return (
    photo.status === "APPROVED" &&
    photo.sharedGroupIds.includes(membershipGroupId) &&
    photo.wedding.albumExpiresAt.getTime() > now.getTime()
  );
}

/** Wedding if `userId` is its bride, else null. */
export async function getWeddingForBride(slug: string, userId: string) {
  const wedding = await db.wedding.findUnique({ where: { slug } });
  return wedding && wedding.brideId === userId ? wedding : null;
}

/** Membership (with group + wedding) for the group invite code, if this user is a member of that wedding. */
export async function getMembershipByInviteCode(code: string, userId: string) {
  const group = await db.group.findUnique({ where: { inviteCode: code }, include: { wedding: true } });
  if (!group) return null;
  const membership = await db.membership.findUnique({
    where: { weddingId_userId: { weddingId: group.weddingId, userId } },
    include: { group: true, wedding: true },
  });
  return membership;
}

/** DB-backed check; `photoId` photo must exist. */
export async function canViewPhoto(photoId: string, userId: string): Promise<boolean> {
  const photo = await db.photo.findUnique({
    where: { id: photoId },
    include: { shares: true, wedding: true },
  });
  if (!photo) return false;
  const membership = await db.membership.findUnique({
    where: { weddingId_userId: { weddingId: photo.weddingId, userId } },
  });
  return canViewPhotoRule(
    { status: photo.status, sharedGroupIds: photo.shares.map((s) => s.groupId), wedding: photo.wedding },
    userId,
    membership?.groupId ?? null,
  );
}

/** Pure rule: a membership the bride may manage as a guest (same wedding, never the bride's own). */
export function isManageableGuest(m: { weddingId: string; role: "BRIDE" | "GUEST" } | null, weddingId: string): boolean {
  return !!m && m.weddingId === weddingId && m.role === "GUEST";
}

/** Guest membership of this wedding by id; null for another wedding's id or the bride's own membership. */
export async function getGuestMembership(weddingId: string, membershipId: string) {
  return db.membership.findFirst({ where: { id: membershipId, weddingId, role: "GUEST" } });
}