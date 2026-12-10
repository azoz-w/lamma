"use client";

import { useActionState } from "react";
import { Button, Input, Label } from "@/components/ui";
import { sg } from "@/lib/strings/setup-guest";
import { saveDetailsAction, type FormState } from "./actions";

type Initial = { slug?: string; brideName: string; date: string; time: string; venue: string };

export function DetailsForm({ initial }: { initial: Initial }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveDetailsAction, {});
  const c = sg.create;
  return (
    <form action={action} className="flex flex-1 flex-col gap-4">
      {initial.slug && <input type="hidden" name="w" value={initial.slug} />}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="bn">{c.brideName}</Label>
        <Input id="bn" name="brideName" defaultValue={initial.brideName} required maxLength={60} />
      </div>
      <div className="flex gap-3">
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="dt">{c.date}</Label>
          <Input id="dt" name="date" type="date" defaultValue={initial.date} required />
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="tm">{c.time}</Label>
          <Input id="tm" name="time" type="time" defaultValue={initial.time} />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="hl">{c.venue}</Label>
        <Input id="hl" name="venue" defaultValue={initial.venue} placeholder={c.venuePlaceholder} maxLength={120} />
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">{c.approver}</p>
        <div className="flex items-center gap-2">
          <span className="rounded-full border-[1.5px] border-plum bg-plum-soft px-4 py-2 text-sm font-semibold">
            {c.onlyMe}
          </span>
          <span className="text-[13px] text-muted">{c.helperSoon}</span>
        </div>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <div className="flex-1" />
      <Button type="submit" disabled={pending} className="min-h-[54px] text-[17px] font-bold">
        {c.nextDesign}
      </Button>
    </form>
  );
}
