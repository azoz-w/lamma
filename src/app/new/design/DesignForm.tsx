"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { COLORS, COLOR_HEX, FACE, PAPER, STYLES, type ColorId, type StyleId } from "@/lib/theme";
import { sg } from "@/lib/strings/setup-guest";
import { saveDesignAction } from "../actions";

export function DesignForm(props: {
  slug: string;
  brideName: string;
  dateText: string;
  initialStyle: StyleId;
  initialColor: ColorId;
}) {
  const [style, setStyle] = useState<StyleId>(props.initialStyle);
  const [color, setColor] = useState<ColorId>(props.initialColor);
  const ink = COLOR_HEX[color];
  const d = sg.design;
  return (
    <form action={saveDesignAction} className="flex flex-1 flex-col gap-5">
      <input type="hidden" name="w" value={props.slug} />
      <input type="hidden" name="style" value={style} />
      <input type="hidden" name="color" value={color} />
      <div
        className="flex flex-col items-center gap-2 rounded-2xl border border-line px-5 py-7 text-center"
        style={{ background: PAPER[style] }}
      >
        <svg aria-hidden width="56" height="28" viewBox="0 0 56 28" fill="none" stroke={ink} strokeWidth="1.4">
          <path d="M2 14h18M36 14h18" />
          <path d="M28 4c4 4 4 16 0 20c-4-4-4-16 0-20z" />
        </svg>
        <span className="text-sm text-muted">{d.invitedTo}</span>
        <span className="text-[56px] font-bold leading-[1.1]" style={{ fontFamily: FACE[style], color: ink }}>
          {props.brideName}
        </span>
        <span className="text-sm text-muted">{props.dateText}</span>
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
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={d.colors[c]}
              aria-pressed={color === c}
              onClick={() => setColor(c)}
              className="flex size-11 items-center justify-center rounded-full border-2"
              style={{ borderColor: color === c ? "#2B1B2A" : "transparent" }}
            >
              <span className="size-8 rounded-full" style={{ background: COLOR_HEX[c] }} />
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1" />
      <Button type="submit" className="min-h-[54px] text-[17px] font-bold">
        {d.nextGuests}
      </Button>
    </form>
  );
}
