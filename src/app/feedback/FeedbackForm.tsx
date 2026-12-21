"use client";

import { useActionState } from "react";
import { Button, Label, LinkButton } from "@/components/ui";
import { FEEDBACK_MAX } from "@/lib/feedback-logic";
import { feedback as t } from "@/lib/strings/guests";
import { submitFeedbackAction, type FeedbackState } from "./actions";

export function FeedbackForm({ from }: { from: string }) {
  const [state, action, pending] = useActionState<FeedbackState, FormData>(submitFeedbackAction, {});
  if (state.sent) {
    return (
      <div role="status" data-testid="feedback-thanks" className="flex flex-col gap-3 rounded-2xl bg-plum-soft p-5 text-center">
        <p className="text-lg font-bold">{t.thanksTitle}</p>
        <p className="text-sm leading-[1.8]">{t.thanksBody}</p>
        <LinkButton href={from} variant="secondary">
          {t.back}
        </LinkButton>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="path" value={from} />
      <Label htmlFor="fb-text">{t.label}</Label>
      <textarea
        id="fb-text"
        name="text"
        required
        maxLength={FEEDBACK_MAX}
        rows={6}
        placeholder={t.placeholder}
        className="w-full rounded-xl border-[1.5px] border-input-line bg-white px-3.5 py-3 text-base leading-[1.7] outline-none focus:border-plum"
      />
      {state.error && (
        <p role="alert" className="text-[13px] text-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {t.send}
      </Button>
      <LinkButton href={from} variant="ghost">
        {t.back}
      </LinkButton>
    </form>
  );
}