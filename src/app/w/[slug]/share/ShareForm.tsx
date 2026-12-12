"use client";

import { useState } from "react";
import { shareAction } from "./actions";
import { arDigits } from "@/lib/bride-logic";
import { bride as t } from "@/lib/strings/bride";

export function ShareForm({
  slug,
  photos,
  groups,
  expiresLabel,
}: {
  slug: string;
  photos: { id: string }[];
  groups: { id: string; name: string; count: number }[];
  expiresLabel: string;
}) {
  const [pPick, setPPick] = useState<string[]>(photos.map((p) => p.id));
  const [gPick, setGPick] = useState<string[]>([]);
  const toggle = (list: string[], set: (v: string[]) => void, id: string) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const ready = pPick.length > 0 && gPick.length > 0;

  return (
    <form action={shareAction} className="flex flex-1 flex-col gap-4">
      <input type="hidden" name="slug" value={slug} />
      {pPick.map((id) => (
        <input key={id} type="hidden" name="photos" value={id} />
      ))}
      {gPick.map((id) => (
        <input key={id} type="hidden" name="groups" value={id} />
      ))}

      <fieldset className="flex flex-col gap-2 border-0 p-0">
        <legend className="mb-2 p-0 text-[15px] font-semibold">{t.share.photosLegend}</legend>
        <div className="grid grid-cols-4 gap-1.5">
          {photos.map((p, i) => {
            const on = pPick.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                aria-label={t.share.photoLabel(i + 1)}
                onClick={() => toggle(pPick, setPPick, p.id)}
                className={`relative aspect-square overflow-hidden rounded-lg border-[3px] bg-plum-soft p-0 ${
                  on ? "border-plum" : "border-transparent opacity-60"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/photos/${p.id}/view?size=thumb`} alt="" loading="lazy" className="size-full object-cover" />
                {on && (
                  <span className="absolute start-1 top-1 size-5 rounded-full bg-plum text-center text-xs leading-5 text-white">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2 border-0 p-0">
        <legend className="mb-2 p-0 text-[15px] font-semibold">{t.share.groups}</legend>
        {groups.map((g) => {
          const on = gPick.includes(g.id);
          return (
            <button
              key={g.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(gPick, setGPick, g.id)}
              className={`flex min-h-[52px] items-center justify-between rounded-xl border-[1.5px] bg-white px-4 text-sm ${
                on ? "border-plum" : "border-line"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`size-5 rounded-[5px] border-[1.5px] border-plum text-center text-[13px] leading-[18px] text-white ${
                    on ? "bg-plum" : "bg-white"
                  }`}
                >
                  {on ? "✓" : ""}
                </span>
                {g.name}
              </span>
              <span className="text-muted">
                {arDigits(g.count)} ضيفة
              </span>
            </button>
          );
        })}
      </fieldset>

      <div className="flex flex-col gap-2">
        <p className="text-[15px] font-semibold">{t.share.privacy}</p>
        {[t.share.viewOnly, t.share.watermark].map((label) => (
          <div
            key={label}
            className="flex min-h-[52px] items-center justify-between gap-3 rounded-xl border border-line bg-white px-4"
          >
            <span className="text-sm">{label}</span>
            <span className="rounded-full bg-success-soft px-2.5 py-1 text-xs font-semibold text-success">
              {t.share.alwaysOn}
            </span>
          </div>
        ))}
        <div className="flex min-h-[52px] items-center justify-between rounded-xl border border-line bg-white px-4 text-sm">
          <span>{t.share.expires}</span>
          <span className="font-semibold">{expiresLabel}</span>
        </div>
      </div>

      <div className="flex-1" />
      <button
        type="submit"
        disabled={!ready}
        className="min-h-[52px] rounded-xl bg-plum text-base font-semibold text-white disabled:opacity-50"
      >
        {gPick.length === 0 ? t.share.pickGroup : pPick.length === 0 ? t.share.pickPhoto : t.share.submit}
      </button>
    </form>
  );
}
