"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getMembershipByInviteCode } from "@/lib/authz";
import { CONSENT_VERSION } from "@/lib/consent";
import * as storage from "@/lib/storage";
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
  const photo = await db.photo.findFirst({
    where: { id: photoId, uploaderId: user.id, weddingId: m.weddingId, status: "PENDING" },
  });
  if (!photo) return;
  const deleted = await db.$transaction(async (tx) => {
    const r = await tx.photo.deleteMany({ where: { id: photo.id, status: "PENDING" } });
    if (r.count === 0) return false;
    await tx.wedding.update({ where: { id: m.weddingId }, data: { storageUsedBytes: { decrement: photo.bytes } } });
    return true;
  });
  if (deleted) await storage.delete(photo.storageKey).catch((e) => console.error(e));
  revalidatePath(`/i/${code}/upload`);
}
