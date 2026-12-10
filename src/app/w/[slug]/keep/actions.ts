"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireBride } from "@/lib/bride";

export async function endAlbumAction(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const { wedding } = await requireBride(slug, `/w/${slug}/keep`);
  await db.wedding.update({ where: { id: wedding.id }, data: { albumExpiresAt: new Date() } });
  revalidatePath(`/w/${slug}`, "layout");
  redirect(`/w/${slug}/keep`);
}
