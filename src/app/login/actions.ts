"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { getOtpProvider } from "@/lib/otp";
import { normalizePhone } from "@/lib/phone";
import { safeNext } from "@/lib/safe-next";
import { createSession } from "@/lib/session";
import { ar } from "@/lib/strings/ar";

export type SendState = { ok: boolean; error?: string; phone?: string; channel?: "whatsapp" | "sms"; needsName?: boolean };

export async function sendCodeAction(_prev: SendState, formData: FormData): Promise<SendState> {
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  if (!phone) return { ok: false, error: ar.login.errPhone };
  const channel = formData.get("channel") === "sms" ? "sms" : "whatsapp";
  try {
    await getOtpProvider().send(phone, channel);
  } catch (e) {
    console.error(e);
    return { ok: false, error: ar.login.errSend };
  }
  const user = await db.user.findUnique({ where: { phone } });
  return { ok: true, phone, channel, needsName: !user?.name };
}

export type VerifyState = { error?: string };

const verifySchema = z.object({
  phone: z.string(),
  code: z.string().regex(/^\d{6}$/),
  name: z.string().trim().max(60).optional(),
});

export async function verifyCodeAction(_prev: VerifyState, formData: FormData): Promise<VerifyState> {
  const parsed = verifySchema.safeParse({
    phone: formData.get("phone"),
    code: String(formData.get("code") ?? "").replace(/\D/g, ""),
    name: formData.get("name") || undefined,
  });
  if (!parsed.success) return { error: ar.login.errCode };
  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return { error: ar.login.errPhone };

  const ok = await getOtpProvider().verify(phone, parsed.data.code);
  if (!ok) return { error: ar.login.errCode };

  let user = await db.user.findUnique({ where: { phone } });
  if (!user) {
    if (!parsed.data.name) return { error: ar.login.errName };
    user = await db.user.create({ data: { phone, name: parsed.data.name } });
  } else if (!user.name && parsed.data.name) {
    user = await db.user.update({ where: { id: user.id }, data: { name: parsed.data.name } });
  } else if (!user.name) {
    return { error: ar.login.errName };
  }

  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}
