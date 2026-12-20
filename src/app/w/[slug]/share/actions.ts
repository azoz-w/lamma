"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireBride } from "@/lib/bride";
import { guestsReached, newShareRows } from "@/lib/bride-logic";

export async function shareAction(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const photoIds = formData.getAll("photos").map(String);
  const groupIds = formData.getAll("groups").map(String);
  const { wedding } = await requireBride(slug, `/w/${slug}/share`);
  if (photoIds.length === 0 || groupIds.length === 0) redirect(`/w/${slug}/share`);

  const [photos, groups, members] = await Promise.all([
    db.photo.findMany({
      where: { id: { in: photoIds }, weddingId: wedding.id, status: "APPROVED" },
      include: { shares: { select: { groupId: true } } },
    }),
    db.group.findMany({ where: { id: { in: groupIds }, weddingId: wedding.id }, select: { id: true } }),
    db.membership.findMany({
      where: { weddingId: wedding.id, groupId: { in: groupIds } },
      select: { userId: true, groupId: true, role: true },
    }),
  ]);
  const validGroups = groups.map((g) => g.id);
  const rows = newShareRows(
    photos.map((p) => ({ id: p.id, sharedGroupIds: p.shares.map((s) => s.groupId) })),
    photos.map((p) => p.id),
    validGroups,
  );
  await db.photoShare.createMany({ data: rows, skipDuplicates: true });
  const reached = guestsReached(members, validGroups);
  revalidatePath(`/w/${slug}`, "layout");
  redirect(`/w/${slug}/share?shared=${photos.length}&reached=${reached}&groups=${validGroups.join(",")}`);
}
