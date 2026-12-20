"use client";

import { useState } from "react";
import { EmptyState, Pill } from "@/components/ui";
import { launch } from "@/lib/strings/launch";
import { sg } from "@/lib/strings/setup-guest";

type P = { id: string; category: "PREP" | "PARTY" | "AFTER" };
const block = (e: { preventDefault: () => void }) => e.preventDefault();

export function AlbumGrid({ photos }: { photos: P[] }) {
  const [tab, setTab] = useState<"ALL" | P["category"]>("ALL");
  const [open, setOpen] = useState<string | null>(null);
  const a = sg.album;
  const shown = tab === "ALL" ? photos : photos.filter((p) => p.category === tab);
  const tabs: ["ALL" | P["category"], string][] = [
    ["ALL", a.all],
    ["PREP", sg.upload.categories.PREP],
    ["PARTY", sg.upload.categories.PARTY],
    ["AFTER", sg.upload.categories.AFTER],
  ];
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {tabs.map(([id, label]) => (
          <Pill key={id} selected={tab === id} onClick={() => setTab(id)} className="min-h-10 px-3.5 text-[13px]">
            {label}
          </Pill>
        ))}
      </div>
      {photos.length === 0 ? (
        <EmptyState title={launch.empty.album.title} body={launch.empty.album.body} />
      ) : shown.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">{a.emptyTab}</p>
      ) : (
        <div className="grid grid-cols-3 gap-1.5" onContextMenu={block}>
          {shown.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-label={a.open}
              onClick={() => setOpen(p.id)}
              className="aspect-square overflow-hidden rounded-lg bg-plum-soft"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/photos/${p.id}/view?size=thumb`}
                alt=""
                loading="lazy"
                draggable={false}
                onDragStart={block}
                className="size-full select-none object-cover [-webkit-touch-callout:none]"
              />
            </button>
          ))}
        </div>
      )}
      {open && (
        <div role="dialog" aria-modal className="fixed inset-0 z-50 flex flex-col gap-3 bg-black/90 p-4" onContextMenu={block}>
          <button
            type="button"
            onClick={() => setOpen(null)}
            aria-label={a.close}
            className="min-h-11 self-start rounded-full bg-white/15 px-4 text-sm font-semibold text-white"
          >
            {a.close}
          </button>
          <div className="flex min-h-0 flex-1 items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/photos/${open}/view`}
              alt=""
              draggable={false}
              onDragStart={block}
              className="max-h-full max-w-full select-none object-contain [-webkit-touch-callout:none]"
            />
          </div>
          <p className="text-center text-xs text-white/80">{a.wm}</p>
        </div>
      )}
    </>
  );
}
