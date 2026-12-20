"use client";

import { useState } from "react";
import { reviewAction } from "./actions";
import { EmptyState } from "@/components/ui";
import { launch } from "@/lib/strings/launch";
import { bride as t } from "@/lib/strings/bride";

type Cat = "PREP" | "PARTY" | "AFTER";
export type ReviewPhoto = { id: string; category: Cat; uploader: string };

const TABS = ["all", "PREP", "PARTY", "AFTER"] as const;

export function ReviewGrid({ slug, photos }: { slug: string; photos: ReviewPhoto[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("all");
  const [sel, setSel] = useState<string[]>([]);

  const visible = photos.filter((p) => tab === "all" || p.category === tab);
  const selected = visible.filter((p) => sel.includes(p.id)).map((p) => p.id);
  const names = [...new Set(visible.map((p) => p.uploader))].join("، ");
  const flip = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <form action={reviewAction} className="flex flex-1 flex-col gap-3.5">
      <input type="hidden" name="slug" value={slug} />
      {selected.map((id) => (
        <input key={id} type="hidden" name="ids" value={id} />
      ))}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setSel(visible.map((p) => p.id))}
          className="min-h-11 px-1 text-sm text-plum"
        >
          {t.review.selectAll}
        </button>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map((k) => {
          const on = tab === k;
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setTab(k)}
              className={`min-h-11 rounded-full border-[1.5px] px-3.5 text-[13px] font-semibold ${
                on ? "border-plum bg-plum text-white" : "border-input-line bg-white text-ink"
              }`}
            >
              {t.review.tabs[k]}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {visible.map((p, i) => {
          const on = selected.includes(p.id);
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              aria-label={t.review.photoLabel(i + 1)}
              onClick={() => flip(p.id)}
              className={`relative aspect-square overflow-hidden rounded-[10px] border-[3px] bg-plum-soft p-0 ${
                on ? "border-plum" : "border-transparent"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/photos/${p.id}/view?size=thumb`} alt="" loading="lazy" className="size-full object-cover" />
              <span
                className={`absolute start-1.5 top-1.5 size-[22px] rounded-full border-[1.5px] border-white text-center text-[13px] leading-5 text-white ${
                  on ? "bg-plum" : "bg-white/60"
                }`}
              >
                {on ? "✓" : ""}
              </span>
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        photos.length === 0 ? (
          <EmptyState title={launch.empty.review.title} body={launch.empty.review.body} />
        ) : (
          <p className="py-8 text-center text-sm text-muted">{t.review.empty}</p>
        )
      ) : (
        <p className="text-xs text-muted">
          {t.review.from(names)}
          {tab !== "all" ? ` · ${t.review.section(t.review.tabs[tab])}` : ""}
        </p>
      )}

      <div className="flex-1" />
      <div className="flex gap-2.5">
        <button
          type="submit"
          name="intent"
          value="approve"
          disabled={selected.length === 0}
          className="min-h-[52px] flex-[2] rounded-xl bg-plum text-[15px] font-semibold text-white disabled:opacity-50"
        >
          {t.review.approve(selected.length)}
        </button>
        <button
          type="submit"
          name="intent"
          value="delete"
          disabled={selected.length === 0}
          onClick={(e) => {
            if (!confirm(t.review.confirmDelete)) e.preventDefault();
          }}
          className="min-h-[52px] flex-1 rounded-xl border-[1.5px] border-danger bg-white text-[15px] font-semibold text-danger disabled:opacity-50"
        >
          {t.review.remove}
        </button>
      </div>
    </form>
  );
}
