"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, Pill } from "@/components/ui";
import { sg } from "@/lib/strings/setup-guest";
import { CATEGORIES, type Category } from "@/lib/upload-validate";
import { runPool, uploadPhoto, type Phase } from "@/lib/upload-client";

type Item = {
  file: File;
  state: "waiting" | "uploading" | "done" | "failed";
  phase?: Phase;
  pct: number;
  error?: string;
};

const PARALLEL = 3;

export function UploadForm({ code }: { code: string }) {
  const [category, setCategory] = useState<Category | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [phase, setPhase] = useState<"pick" | "sending" | "sent">("pick");
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const u = sg.upload;

  const patch = (i: number, p: Partial<Item>) => setItems((cur) => cur.map((it, j) => (j === i ? { ...it, ...p } : it)));

  async function run() {
    if (!category) return;
    setPhase("sending");
    const todo = items.map((_, i) => i).filter((i) => items[i].state !== "done");
    await runPool(todo, PARALLEL, async (i) => {
      patch(i, { state: "uploading", phase: "uploading", pct: 0, error: undefined });
      try {
        await uploadPhoto(code, items[i].file, category, (ph, pct) => patch(i, { phase: ph, pct }));
        patch(i, { state: "done", pct: 100 });
      } catch (e) {
        patch(i, { state: "failed", error: e instanceof Error ? e.message : u.failed });
      }
    });
    setPhase("sent");
    router.refresh();
  }

  if (phase === "sent") {
    const ok = items.filter((i) => i.state === "done").length;
    const bad = items.length - ok;
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-white p-6 text-center">
        <svg aria-hidden width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#2F6B4F" strokeWidth="1.6">
          <circle cx="12" cy="12" r="9" />
          <path d="M8 12.5l2.6 2.6L16 9.5" />
        </svg>
        <p className="text-lg font-bold">{u.successTitle}</p>
        <p className="text-sm leading-[1.7] text-muted-strong">{u.successBody}</p>
        {bad > 0 && (
          <div role="alert" className="text-sm text-danger">
            <p>{u.partial(ok, bad)}</p>
            {[...new Set(items.filter((i) => i.error).map((i) => i.error))].map((e) => (
              <p key={e}>{e}</p>
            ))}
          </div>
        )}
        <Button
          variant="secondary"
          onClick={() => {
            setItems([]);
            setPhase("pick");
          }}
        >
          {u.again}
        </Button>
      </div>
    );
  }

  const sending = phase === "sending";
  return (
    <>
      <div className="flex flex-col gap-2.5">
        <p className="text-sm font-semibold">{u.when}</p>
        <div className="flex gap-2">
          {CATEGORIES.map((c) => (
            <Pill key={c} selected={category === c} onClick={() => setCategory(c)} disabled={sending}>
              {u.categories[c]}
            </Pill>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <input
          ref={input}
          type="file"
          accept="image/*,.heic,.heif"
          multiple
          hidden
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            setItems(files.map((file) => ({ file, state: "waiting", pct: 0 })));
            e.target.value = "";
          }}
        />
        <button
          type="button"
          disabled={sending}
          onClick={() => input.current?.click()}
          className="flex min-h-[140px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-input-line bg-white"
        >
          <svg aria-hidden width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#5B2A55" strokeWidth="1.6">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <circle cx="9" cy="10" r="1.6" />
            <path d="M21 16l-5-5-8 8" />
          </svg>
          <span className="text-[15px] font-semibold text-plum">{u.pick}</span>
          <span className="text-xs text-muted">{u.photosOnly}</span>
        </button>

        {items.length > 0 && (
          <div className="flex flex-col gap-3">
            <p className="text-sm font-semibold">{u.count(items.length)}</p>
            <ul className="flex flex-col gap-1.5">
              {items.map((it, i) => (
                <li key={i} className="flex flex-col gap-1.5 rounded-lg bg-white px-3 py-2 text-[13px]">
                  <div className="flex items-center justify-between gap-3">
                    <span dir="ltr" className="truncate">{it.file.name}</span>
                    <span
                      className={`flex-none ${it.state === "failed" ? "text-danger" : it.state === "done" ? "text-success" : "text-muted"}`}
                    >
                      {it.state === "waiting"
                        ? u.waiting
                        : it.state === "done"
                          ? u.done
                          : it.state === "failed"
                            ? u.failed
                            : it.phase === "converting"
                              ? u.converting
                              : it.phase === "processing"
                                ? u.processing
                                : it.phase === "retrying"
                                  ? u.retrying
                                  : u.percent(it.pct)}
                    </span>
                  </div>
                  {it.state === "uploading" && (
                    <div
                      role="progressbar"
                      aria-valuenow={it.pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-1.5 overflow-hidden rounded-full bg-plum-soft"
                    >
                      <div className="h-full bg-plum transition-[width]" style={{ width: `${it.pct}%` }} />
                    </div>
                  )}
                  {it.state === "failed" && it.error && <span className="text-xs text-danger">{it.error}</span>}
                </li>
              ))}
            </ul>
            <Button disabled={!category || sending} onClick={run}>
              {u.send}
            </Button>
            {!category && <p className="text-xs text-muted">{u.errCategory}</p>}
          </div>
        )}
      </div>
    </>
  );
}
