"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { getWeddingForBride } from "@/lib/authz";
import { requireUser } from "@/lib/session";
import { albumExpiry, shortCode } from "@/lib/codes";
import { COLORS, STYLES } from "@/lib/theme";
import { sg } from "@/lib/strings/setup-guest";

export type FormState = { error?: string };

const detailsSchema = z.object({
  brideName: z.string().trim().min(1, sg.create.errName).max(60),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, sg.create.errDate),
  time: z.string().regex(/^\d{1,2}:\d{2}$/).optional().or(z.literal("")),
  venue: z.string().trim().max(120).optional(),
});

const DEFAULT_GROUPS = ["العائلة", "الصديقات المقرّبات", "كل الضيفات"];

export async function saveDetailsAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const slugIn = String(fd.get("w") ?? "");
  const user = await requireUser(slugIn ? `/new?w=${slugIn}` : "/new");
  const parsed = detailsSchema.safeParse({
    brideName: fd.get("brideName"),
    date: fd.get("date"),
    time: fd.get("time") ?? "",
    venue: fd.get("venue") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { brideName, date, time, venue } = parsed.data;
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return { error: sg.create.errDate };
  const data = { brideName, date: d, time: time || null, venue: venue || null, albumExpiresAt: albumExpiry(d) };

  if (slugIn) {
    const w = await getWeddingForBride(slugIn, user.id);
    if (!w) return { error: sg.create.errName };
    await db.wedding.update({ where: { id: w.id }, data });
    redirect(`/new/design?w=${w.slug}`);
  }

  const wedding = await db.wedding.create({
    data: {
      ...data,
      slug: shortCode(5),
      brideId: user.id,
      groups: {
        create: DEFAULT_GROUPS.map((name, i) => ({ name, sortOrder: i, inviteCode: shortCode(5) })),
      },
    },
    include: { groups: { orderBy: { sortOrder: "asc" } } },
  });
  await db.membership.create({
    data: { weddingId: wedding.id, userId: user.id, groupId: wedding.groups[0].id, role: "BRIDE", rsvp: "YES" },
  });
  redirect(`/new/design?w=${wedding.slug}`);
}

export async function saveDesignAction(fd: FormData): Promise<void> {
  const slug = String(fd.get("w") ?? "");
  const user = await requireUser(`/new/design?w=${slug}`);
  const w = await getWeddingForBride(slug, user.id);
  if (!w) redirect("/new");
  const style = z.enum(STYLES).catch("classic").parse(fd.get("style"));
  const color = z.enum(COLORS).catch("plum").parse(fd.get("color"));
  await db.wedding.update({ where: { id: w.id }, data: { style, color } });
  redirect(`/new/groups?w=${slug}`);
}

export async function addGroupAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const slug = String(fd.get("w") ?? "");
  const user = await requireUser(`/new/groups?w=${slug}`);
  const w = await getWeddingForBride(slug, user.id);
  if (!w) redirect("/new");
  const name = String(fd.get("name") ?? "").trim().slice(0, 60);
  if (!name) return { error: sg.groups.errGroupName };
  const last = await db.group.findFirst({ where: { weddingId: w.id }, orderBy: { sortOrder: "desc" } });
  await db.group.create({
    data: { weddingId: w.id, name, inviteCode: shortCode(5), sortOrder: (last?.sortOrder ?? -1) + 1 },
  });
  redirect(`/new/groups?w=${slug}`);
}
