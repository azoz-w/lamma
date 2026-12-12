"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireBride } from "@/lib/bride";
import { deletePhotoObjects } from "@/lib/photo-storage";

export async function reviewAction(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const intent = String(formData.get("intent") ?? "");
  const ids = [...new Set(formData.getAll("ids").map(String))];
  const { wedding } = await requireBride(slug, `/w/${slug}/review`);

  if (ids.length === 0 || (intent !== "approve" && intent !== "delete")) redirect(`/w/${slug}/review`);

  // Only this wedding's still-pending photos can be affected.
  const photos = await db.photo.findMany({
    where: { id: { in: ids }, weddingId: wedding.id, status: "PENDING" },
    select: { id: true, bytes: true, storageKey: true, displayKey: true, thumbKey: true },
  });
  const photoIds = photos.map((p) => p.id);

  if (intent === "approve") {
    await db.photo.updateMany({ where: { id: { in: photoIds } }, data: { status: "APPROVED" } });
    revalidatePath(`/w/${slug}`, "layout");
    redirect(`/w/${slug}/review?approved=${photos.length}`);
  }

  const total = photos.reduce((s, p) => s + p.bytes, 0);
  await db.$transaction(async (tx) => {
    await tx.photo.updateMany({ where: { id: { in: photoIds } }, data: { status: "REJECTED" } });
    const current = await tx.wedding.findUniqueOrThrow({
      where: { id: wedding.id },
      select: { storageUsedBytes: true },
    });
    const next = current.storageUsedBytes - BigInt(total);
    await tx.wedding.update({
      where: { id: wedding.id },
      data: { storageUsedBytes: next < BigInt(0) ? BigInt(0) : next },
    });
  });
  await Promise.all(photos.map((p) => deletePhotoObjects(p)));
  revalidatePath(`/w/${slug}`, "layout");
  redirect(`/w/${slug}/review?deleted=${photos.length}`);
}
