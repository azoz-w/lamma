"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { getOtpProvider, OtpSendError, smsAvailable } from "@/lib/otp";
import { normalizePhone } from "@/lib/phone";
import { safeNext } from "@/lib/safe-next";
import { CONSENT_VERSION, hasCurrentConsent } from "@/lib/consent";
import { limitOtp } from "@/lib/rate-limit";
import { createSession } from "@/lib/session";
import { ar } from "@/lib/strings/ar";

export type SendState = { ok: boolean; error?: string; phone?: string; channel?: "whatsapp" | "sms"; needsName?: boolean; needsConsent?: boolean };

export async function sendCodeAction(_prev: SendState, formData: FormData): Promise<SendState> {
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  if (!phone) return { ok: false, error: ar.login.errPhone };
  const channel = formData.get("channel") === "sms" ? "sms" : "whatsapp";
  if (channel === "sms" && !smsAvailable()) return { ok: false, error: ar.login.errSmsUnavailable };
  const limited = await limitOtp("send", phone);
  if (!limited.ok) return { ok: false, error: ar.login.errLimited(limited.retryAfterMs) };
  try {
    await getOtpProvider().send(phone, channel);
  } catch (e) {
    console.error(e);
    return { ok: false, error: e instanceof OtpSendError ? e.userMessage : ar.login.errSend };
  }
  const user = await db.user.findUnique({ where: { phone } });
  return { ok: true, phone, channel, needsName: !user?.name, needsConsent: !user || !hasCurrentConsent(user) };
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

  const limited = await limitOtp("verify", phone);
  if (!limited.ok) return { error: ar.login.errLimited(limited.retryAfterMs) };

  const ok = await getOtpProvider().verify(phone, parsed.data.code);
  if (!ok) return { error: ar.login.errCode };

  let user = await db.user.findUnique({ where: { phone } });
  if (!user) {
    if (!parsed.data.name) return { error: ar.login.errName };
    if (formData.get("consent") !== "on") return { error: ar.login.errConsent };
    user = await db.user.create({
      data: { phone, name: parsed.data.name, consentedAt: new Date(), consentVersion: CONSENT_VERSION },
    });
  } else if (!user.name && parsed.data.name) {
    user = await db.user.update({ where: { id: user.id }, data: { name: parsed.data.name } });
  } else if (!user.name) {
    return { error: ar.login.errName };
  }

  if (!hasCurrentConsent(user)) {
    if (formData.get("consent") !== "on") return { error: ar.login.errConsent };
    user = await db.user.update({ where: { id: user.id }, data: { consentedAt: new Date(), consentVersion: CONSENT_VERSION } });
  }

  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}
