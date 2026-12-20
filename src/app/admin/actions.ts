"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "./guard";

const GB = 1024 ** 3;

/** The only write on /admin: set a wedding's storage limit (1–500 GB). */
export async function setStorageLimit(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const gb = Number(formData.get("gb"));
  if (!id || !Number.isFinite(gb) || gb < 1 || gb > 500) return;
  await db.wedding.updateMany({ where: { id }, data: { storageLimitBytes: BigInt(Math.round(gb * GB)) } });
  revalidatePath("/admin");
}
