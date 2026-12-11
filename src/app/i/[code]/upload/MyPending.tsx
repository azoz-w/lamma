"use client";

import { useTransition } from "react";
import { sg } from "@/lib/strings/setup-guest";
import { deleteOwnPendingPhotoAction } from "../actions";

export function MyPending({ code, photos }: { code: string; photos: { id: string; category: "PREP" | "PARTY" | "AFTER" }[] }) {
  const [pending, start] = useTransition();
  const u = sg.upload;
  if (photos.length === 0) return null;
  return (
    <section className="flex flex-col gap-2.5 rounded-2xl border border-line bg-white p-4">
      <p className="text-[15px] font-bold">{u.mineTitle}</p>
      <p className="text-xs text-muted">{u.mineBody}</p>
      <ul className="flex flex-col gap-1.5">
        {photos.map((p, i) => (
          <li key={p.id} className="flex items-center justify-between gap-3 text-[13px]">
            <span>{u.mineItem(u.categories[p.category], i + 1)}</span>
            <button
              type="button"
              disabled={pending}
              className="min-h-11 px-3 text-sm text-danger"
              onClick={() => {
                if (window.confirm(u.mineDeleteConfirm)) start(() => deleteOwnPendingPhotoAction(code, p.id));
              }}
            >
              {u.mineDelete}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
