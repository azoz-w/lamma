"use client";

import { useActionState, useState } from "react";
import { Button, Input, Label } from "@/components/ui";
import { COLORS, COLOR_HEX, STYLES, type ColorId, type StyleId } from "@/lib/theme";
import { bride as t } from "@/lib/strings/bride";
import { sg } from "@/lib/strings/setup-guest";
import { updateDetailsAction, type SettingsState } from "./actions";

type Initial = {
  slug: string;
  brideName: string;
  date: string;
  time: string;
  venue: string;
  city: string;
  style: StyleId;
  color: ColorId;
};

export function SettingsForm({ initial, dateNote }: { initial: Initial; dateNote: string }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(updateDetailsAction, {});
  const [style, setStyle] = useState(initial.style);
  const [color, setColor] = useState(initial.color);
  const c = sg.create;
  const d = sg.design;
  return (
    <form action={action} className="flex flex-1 flex-col gap-4">
      <input type="hidden" name="slug" value={initial.slug} />
      <input type="hidden" name="style" value={style} />
      <input type="hidden" name="color" value={color} />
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
      <p className="-mt-2 text-xs leading-relaxed text-muted">{dateNote}</p>
      <div className="flex gap-3">
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="hl">{t.settings.venue}</Label>
          <Input id="hl" name="venue" defaultValue={initial.venue} maxLength={120} />
        </div>
        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="ct">{t.settings.city}</Label>
          <Input id="ct" name="city" defaultValue={initial.city} maxLength={60} />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">{d.style}</p>
        <div className="flex gap-2">
          {STYLES.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={style === s}
              onClick={() => setStyle(s)}
              className={`min-h-11 flex-1 rounded-xl border-[1.5px] text-sm font-semibold ${
                style === s ? "border-plum bg-plum-soft" : "border-input-line bg-white"
              }`}
            >
              {d.styles[s]}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-semibold">{d.color}</p>
        <div className="flex gap-3">
          {COLORS.map((k) => (
            <button
              key={k}
              type="button"
              aria-label={d.colors[k]}
              aria-pressed={color === k}
              onClick={() => setColor(k)}
              className="flex size-11 items-center justify-center rounded-full border-2"
              style={{ borderColor: color === k ? "#2B1B2A" : "transparent" }}
            >
              <span className="size-8 rounded-full" style={{ background: COLOR_HEX[k] }} />
            </button>
          ))}
        </div>
      </div>
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className="rounded-xl bg-success-soft px-3.5 py-3 text-sm text-success">
          {t.settings.saved}
        </p>
      )}
      <Button type="submit" disabled={pending} className="min-h-[54px] text-[17px] font-bold">
        {t.settings.save}
      </Button>
    </form>
  );
}
