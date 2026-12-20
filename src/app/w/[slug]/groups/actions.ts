"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireBride } from "@/lib/bride";
import { shortCode } from "@/lib/codes";
import { bride as t } from "@/lib/strings/bride";
import { decideGroupDelete, moveId } from "@/lib/wedding-logic";

export type GroupState = { error?: string; ok?: string };

async function ctx(fd: FormData) {
  const slug = String(fd.get("slug") ?? "");
  const { wedding } = await requireBride(slug, `/w/${slug}/groups`);
  return { slug, wedding };
}
const done = (slug: string) => revalidatePath(`/w/${slug}`, "layout");

async function ownGroup(weddingId: string, fd: FormData) {
  return db.group.findFirst({ where: { id: String(fd.get("groupId") ?? ""), weddingId } });
}

export async function addGroupAction(_p: GroupState, fd: FormData): Promise<GroupState> {
  const { slug, wedding } = await ctx(fd);
  const name = String(fd.get("name") ?? "").trim().slice(0, 60);
  if (!name) return { error: t.groupsPage.errName };
  const last = await db.group.findFirst({ where: { weddingId: wedding.id }, orderBy: { sortOrder: "desc" } });
  await db.group.create({
    data: { weddingId: wedding.id, name, inviteCode: shortCode(5), sortOrder: (last?.sortOrder ?? -1) + 1 },
  });
  done(slug);
  return {};
}

export async function renameGroupAction(_p: GroupState, fd: FormData): Promise<GroupState> {
  const { slug, wedding } = await ctx(fd);
  const g = await ownGroup(wedding.id, fd);
  const name = String(fd.get("name") ?? "").trim().slice(0, 60);
  if (!g) return {};
  if (!name) return { error: t.groupsPage.errName };
  await db.group.update({ where: { id: g.id }, data: { name } });
  done(slug);
  return { ok: "renamed" };
}

export async function moveGroupAction(fd: FormData): Promise<void> {
  const { slug, wedding } = await ctx(fd);
  const dir = fd.get("dir") === "up" ? "up" : "down";
  const groups = await db.group.findMany({ where: { weddingId: wedding.id }, orderBy: { sortOrder: "asc" } });
  const order = moveId(groups.map((g) => g.id), String(fd.get("groupId") ?? ""), dir);
  await db.$transaction(order.map((id, i) => db.group.update({ where: { id }, data: { sortOrder: i } })));
  done(slug);
}

/** Old code stops working immediately: invite lookups are by `inviteCode`, which is replaced. */
export async function regenerateLinkAction(_p: GroupState, fd: FormData): Promise<GroupState> {
  const { slug, wedding } = await ctx(fd);
  const g = await ownGroup(wedding.id, fd);
  if (!g) return {};
  await db.group.update({ where: { id: g.id }, data: { inviteCode: shortCode(5) } });
  done(slug);
  return { ok: t.groupsPage.regenDone };
}

export async function deleteGroupAction(_p: GroupState, fd: FormData): Promise<GroupState> {
  const { slug, wedding } = await ctx(fd);
  const g = await ownGroup(wedding.id, fd);
  if (!g) return {};
  const [guests, groups] = await Promise.all([
    db.membership.count({ where: { groupId: g.id, role: "GUEST" } }),
    db.group.findMany({ where: { weddingId: wedding.id }, orderBy: { sortOrder: "asc" } }),
  ]);
  const decision = decideGroupDelete(guests, groups.length);
  if (!decision.ok) {
    return { error: decision.reason === "has-guests" ? t.groupsPage.hasGuests(guests) : t.groupsPage.lastGroup };
  }
  // The bride's own membership may sit in this group; keep it alive in another one (cascade would drop it).
  const other = groups.find((x) => x.id !== g.id)!;
  await db.$transaction([
    db.membership.updateMany({ where: { groupId: g.id, role: "BRIDE" }, data: { groupId: other.id } }),
    db.group.delete({ where: { id: g.id } }),
  ]);
  done(slug);
  return {};
}
