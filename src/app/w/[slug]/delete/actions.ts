"use server";

import { redirect } from "next/navigation";
import { requireBride } from "@/lib/bride";
import { bride as t } from "@/lib/strings/bride";
import { deleteWedding } from "@/lib/wedding-delete";
import { confirmationMatches } from "@/lib/wedding-logic";

export type DeleteState = { error?: string };

export async function deleteWeddingAction(_p: DeleteState, fd: FormData): Promise<DeleteState> {
  const slug = String(fd.get("slug") ?? "");
  const { wedding } = await requireBride(slug, `/w/${slug}/delete`);
  if (!confirmationMatches(String(fd.get("confirm") ?? ""), wedding.brideName)) {
    return { error: t.del.mismatch };
  }
  await deleteWedding(wedding.id);
  redirect("/?deleted=1");
}
