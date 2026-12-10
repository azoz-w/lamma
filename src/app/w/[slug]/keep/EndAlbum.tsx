"use client";

import { useState } from "react";
import { endAlbumAction } from "./actions";
import { bride as t } from "@/lib/strings/bride";

export function EndAlbum({ slug, ended }: { slug: string; ended: boolean }) {
  const [confirming, setConfirming] = useState(false);
  if (ended) return <p className="min-h-11 text-sm text-danger">{t.keep.endEnded}</p>;
  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="min-h-11 self-start text-sm text-danger">
        {t.keep.endNow}
      </button>
    );
  }
  return (
    <form action={endAlbumAction} className="flex flex-col gap-2">
      <input type="hidden" name="slug" value={slug} />
      <p className="text-[13px] leading-relaxed text-danger">{t.keep.endConfirm}</p>
      <div className="flex gap-2">
        <button type="submit" className="min-h-11 rounded-[10px] bg-danger px-4 text-sm font-semibold text-white">
          {t.keep.endYes}
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="min-h-11 px-3 text-sm text-plum">
          إلغاء
        </button>
      </div>
    </form>
  );
}
