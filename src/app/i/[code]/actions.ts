"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getMembershipByInviteCode } from "@/lib/authz";
import { CONSENT_VERSION } from "@/lib/consent";
import { deleteRemovedPhotoFiles, deleteUnapprovedPhotos } from "@/lib/photo-cleanup";
import { requireUser } from "@/lib/session";

export async function rsvpAction(code: string, answer: "YES" | "NO"): Promise<void> {
  const user = await requireUser(`/i/${code}`);
  const m = await getMembershipByInviteCode(code, user.id);
  if (!m) return;
  await db.membership.update({ where: { id: m.id }, data: { rsvp: answer } });
  revalidatePath(`/i/${code}`);
}

export async function consentAction(code: string, formData: FormData): Promise<void> {
  const user = await requireUser(`/i/${code}/upload`);
  if (formData.get("consent") !== "on") return;
  await db.user.update({ where: { id: user.id }, data: { consentedAt: new Date(), consentVersion: CONSENT_VERSION } });
  revalidatePath(`/i/${code}/upload`);
}

/** A guest may delete her own photos until the bride acts on them (PENDING only). */
export async function deleteOwnPendingPhotoAction(code: string, photoId: string): Promise<void> {
  const user = await requireUser(`/i/${code}/upload`);
  const m = await getMembershipByInviteCode(code, user.id);
  if (!m) return;
  const removed = await db.$transaction((tx) =>
    deleteUnapprovedPhotos(tx, m.weddingId, { uploaderId: user.id, id: photoId }, ["PENDING"]),
  );
  await deleteRemovedPhotoFiles(m.weddingId, removed);
  revalidatePath(`/i/${code}/upload`);
}
