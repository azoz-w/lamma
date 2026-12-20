"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireBride } from "@/lib/bride";
import { COLORS, STYLES } from "@/lib/theme";
import { bride as t } from "@/lib/strings/bride";
import { detailsUpdateData } from "@/lib/wedding-logic";

export type SettingsState = { error?: string; ok?: boolean };

const schema = z.object({
  brideName: z.string().trim().min(1, t.settings.errName).max(60),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, t.settings.errDate),
  time: z.string().regex(/^\d{1,2}:\d{2}$/).or(z.literal("")),
  venue: z.string().trim().max(120),
  city: z.string().trim().max(60),
  style: z.enum(STYLES),
  color: z.enum(COLORS),
});

export async function updateDetailsAction(_prev: SettingsState, fd: FormData): Promise<SettingsState> {
  const slug = String(fd.get("slug") ?? "");
  const { wedding } = await requireBride(slug, `/w/${slug}/settings`);
  const parsed = schema.safeParse({
    brideName: fd.get("brideName") ?? "",
    date: fd.get("date") ?? "",
    time: fd.get("time") ?? "",
    venue: fd.get("venue") ?? "",
    city: fd.get("city") ?? "",
    style: fd.get("style"),
    color: fd.get("color"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { style, color, date, time, venue, city, brideName } = parsed.data;
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return { error: t.settings.errDate };
  await db.wedding.update({
    where: { id: wedding.id },
    data: {
      ...detailsUpdateData({ brideName, date: d, time: time || null, venue: venue || null, city: city || null }, wedding),
      style,
      color,
    },
  });
  revalidatePath(`/w/${slug}`, "layout");
  return { ok: true };
}
