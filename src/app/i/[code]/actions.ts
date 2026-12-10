"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getMembershipByInviteCode } from "@/lib/authz";
import { requireUser } from "@/lib/session";

export async function rsvpAction(code: string, answer: "YES" | "NO"): Promise<void> {
  const user = await requireUser(`/i/${code}`);
  const m = await getMembershipByInviteCode(code, user.id);
  if (!m) return;
  await db.membership.update({ where: { id: m.id }, data: { rsvp: answer } });
  revalidatePath(`/i/${code}`);
}
