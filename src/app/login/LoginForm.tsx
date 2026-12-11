"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button, Input, Label, Pill } from "@/components/ui";
import { ar } from "@/lib/strings/ar";
import { sendCodeAction, verifyCodeAction, type SendState, type VerifyState } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [channel, setChannel] = useState<"whatsapp" | "sms">("whatsapp");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [sent, setSent] = useState<SendState>({ ok: false });

  const [sendState, sendAction, sending] = useActionState(
    async (prev: SendState, fd: FormData) => {
      const res = await sendCodeAction(prev, fd);
      if (res.ok) {
        setSent(res);
        setStep("code");
      }
      return res;
    },
    { ok: false } as SendState,
  );
  const [verifyState, verifyAction, verifying] = useActionState(
    verifyCodeAction,
    {} as VerifyState,
  );

  if (step === "code") {
    const channelName = sent.channel === "sms" ? ar.login.sms : ar.login.whatsapp;
    return (
      <form action={verifyAction} className="flex flex-col gap-[18px]">
        <input type="hidden" name="phone" value={sent.phone} />
        <input type="hidden" name="next" value={next} />
        <p className="text-sm leading-[1.7]">{ar.login.codeIntro(channelName)}</p>
        <div className="flex flex-col gap-2">
          <Label htmlFor="code" className="sr-only">{ar.login.codeLabel}</Label>
          <Input
            id="code"
            name="code"
            dir="ltr"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            pattern="\d{6}"
            required
            autoFocus
            className="text-center text-[22px] tracking-[0.5em]"
          />
        </div>
        {sent.needsName && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">{ar.login.nameLabel}</Label>
            <Input id="name" name="name" autoComplete="name" required placeholder={ar.login.namePlaceholder} />
            <p className="text-xs text-muted">{ar.login.nameHint}</p>
          </div>
        )}
        {sent.needsConsent && (
          <label className="flex items-start gap-2.5 text-[13px] leading-[1.7]">
            <input type="checkbox" name="consent" required className="mt-1 size-5 flex-none accent-plum" />
            <span>
              {ar.login.consentPrefix}
              <Link href="/privacy" target="_blank" className="font-semibold text-plum underline">
                {ar.login.consentLink}
              </Link>
              {ar.login.consentSuffix}
            </span>
          </label>
        )}
        {verifyState.error && <p role="alert" className="text-sm text-danger">{verifyState.error}</p>}
        <Button type="submit" disabled={verifying}>{ar.login.confirm}</Button>
        <Button variant="ghost" onClick={() => setStep("phone")}>{ar.login.changePhone}</Button>
      </form>
    );
  }

  return (
    <form action={sendAction} className="flex flex-col gap-[18px]">
      <input type="hidden" name="channel" value={channel} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="phone">{ar.login.phoneLabel}</Label>
        <div
          dir="ltr"
          className="flex min-h-[52px] items-center overflow-hidden rounded-xl border-[1.5px] border-input-line bg-white focus-within:border-plum"
        >
          <span className="border-r border-line px-3.5 text-base text-muted">+966</span>
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            required
            placeholder={ar.login.phonePlaceholder}
            className="min-w-0 flex-1 bg-transparent px-3.5 text-base outline-none"
          />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">{ar.login.channelLabel}</p>
        <div className="flex gap-2.5">
          <Pill className="flex-1 rounded-xl" selected={channel === "whatsapp"} onClick={() => setChannel("whatsapp")}>
            {ar.login.whatsapp}
          </Pill>
          <Pill className="flex-1 rounded-xl" selected={channel === "sms"} onClick={() => setChannel("sms")}>
            {ar.login.sms}
          </Pill>
        </div>
      </div>
      {sendState.error && <p role="alert" className="text-sm text-danger">{sendState.error}</p>}
      <Button type="submit" disabled={sending}>{ar.login.send}</Button>
    </form>
  );
}
