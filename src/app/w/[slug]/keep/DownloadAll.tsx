"use client";

import { useState } from "react";
import { makeZip } from "client-zip";
import { bride as t } from "@/lib/strings/bride";
import { chunk, zipFileName, ZIP_BATCH_SIZE } from "@/lib/zip-plan";

type FileEntry = { name: string; url: string };
type FilePicker = (o: { suggestedName: string; types: unknown[] }) => Promise<{ createWritable(): Promise<WritableStream> }>;

function zipOf(files: FileEntry[], onFile: () => void) {
  async function* entries() {
    for (const f of files) {
      const res = await fetch(f.url);
      if (!res.ok) throw new Error(`fetch ${res.status}`);
      onFile();
      yield { name: f.name, input: res, lastModified: new Date() };
    }
  }
  return makeZip(entries());
}

function saveBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

export function DownloadAll({ slug, label }: { slug: string; label: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "none" | "failed">("idle");
  const [progress, setProgress] = useState({ done: 0, total: 0, part: 0, parts: 0 });

  async function run() {
    const picker = (window as unknown as { showSaveFilePicker?: FilePicker }).showSaveFilePicker;
    setState("busy");
    try {
      let writable: WritableStream | null = null;
      // The picker needs the click's user activation, so it opens before any network call.
      if (picker) {
        const handle = await picker({ suggestedName: zipFileName(slug, 1, 1), types: [{ description: "ZIP", accept: { "application/zip": [".zip"] } }] }).catch(
          (e: Error) => {
            if (e.name === "AbortError") throw e;
            return null;
          },
        );
        writable = handle ? await handle.createWritable() : null;
      }
      const res = await fetch(`/api/w/${slug}/downloads`);
      if (!res.ok) throw new Error("list");
      const { files } = (await res.json()) as { files: FileEntry[] };
      if (files.length === 0) {
        await writable?.abort();
        return setState("none");
      }
      let done = 0;
      const tick = () => setProgress((p) => ({ ...p, done: ++done }));
      if (writable) {
        setProgress({ done: 0, total: files.length, part: 1, parts: 1 });
        await zipOf(files, tick).pipeTo(writable);
      } else {
        const batches = chunk(files, ZIP_BATCH_SIZE);
        for (let i = 0; i < batches.length; i++) {
          setProgress({ done, total: files.length, part: i + 1, parts: batches.length });
          const blob = await new Response(zipOf(batches[i], tick)).blob();
          saveBlob(blob, zipFileName(slug, i + 1, batches.length));
          await new Promise((r) => setTimeout(r, 400)); // let the browser start each download
        }
      }
      setState("done");
    } catch (e) {
      setState((e as Error).name === "AbortError" ? "idle" : "failed");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={run}
        disabled={state === "busy"}
        className="flex min-h-11 items-center self-start rounded-[10px] bg-white px-4 text-sm font-bold text-plum disabled:opacity-70"
      >
        {state === "busy" ? t.keep.dlPreparing : label}
      </button>
      {state === "busy" && progress.total > 0 && (
        <p role="status" className="text-[13px] text-[#E8DDE6]">
          {t.keep.dlProgress(progress.done, progress.total)}
          {progress.parts > 1 && ` · ${t.keep.dlPart(progress.part, progress.parts)}`}
        </p>
      )}
      {state === "done" && <p role="status" className="text-[13px] text-[#E8DDE6]">{t.keep.dlDone}</p>}
      {state === "none" && <p role="status" className="text-[13px] text-[#E8DDE6]">{t.keep.dlNone}</p>}
      {state === "failed" && <p role="alert" className="text-[13px] text-[#FFD7D2]">{t.keep.dlFailed}</p>}
    </div>
  );
}
