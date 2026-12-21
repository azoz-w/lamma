"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireBride } from "@/lib/bride";
import { moveGuest, removeGuest } from "@/lib/guests";
import { guests as t } from "@/lib/strings/guests";

export type GuestState = { error?: string; ok?: string };

const idSchema = z.object({ slug: z.string().min(1), membershipId: z.string().min(1) });
const moveSchema = idSchema.extend({ groupId: z.string().min(1) });

function fields(fd: FormData) {
  return Object.fromEntries(["slug", "membershipId", "groupId"].map((k) => [k, fd.get(k)]));
}

export async function moveGuestAction(_p: GuestState, fd: FormData): Promise<GuestState> {
  const parsed = moveSchema.safeParse(fields(fd));
  if (!parsed.success) return { error: t.errGeneric };
  const { slug, membershipId, groupId } = parsed.data;
  const { wedding } = await requireBride(slug, `/w/${slug}/guests`);
  if (!(await moveGuest(wedding.id, membershipId, groupId))) return { error: t.errGeneric };
  revalidatePath(`/w/${slug}`, "layout");
  return { ok: t.moved };
}

export async function removeGuestAction(_p: GuestState, fd: FormData): Promise<GuestState> {
  const parsed = idSchema.safeParse(fields(fd));
  if (!parsed.success) return { error: t.errGeneric };
  const { slug, membershipId } = parsed.data;
  const { wedding } = await requireBride(slug, `/w/${slug}/guests`);
  if (!(await removeGuest(wedding.id, membershipId))) return { error: t.errGeneric };
  revalidatePath(`/w/${slug}`, "layout");
  return {};
}