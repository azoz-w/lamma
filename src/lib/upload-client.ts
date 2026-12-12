"use client";

import { sg } from "@/lib/strings/setup-guest";
import type { Category } from "@/lib/upload-validate";
import { declaredType, isHeicLike, toUploadableFile } from "@/lib/heic-client";

export type Phase = "converting" | "uploading" | "processing" | "retrying";

class UploadError extends Error {
  constructor(message: string, public retryable: boolean) {
    super(message);
  }
}

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new UploadError(sg.upload.errNetwork, true);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new UploadError(body.error ?? sg.upload.failed, res.status >= 500);
  return body as T;
}

function put(url: string, headers: Record<string, string>, file: File, onProgress: (f: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new UploadError(sg.upload.failed, xhr.status >= 500 || xhr.status === 0));
    xhr.onerror = () => reject(new UploadError(sg.upload.errNetwork, true));
    xhr.ontimeout = xhr.onerror;
    xhr.send(file);
  });
}

async function attempt(code: string, file: File, category: Category, report: (phase: Phase, pct: number) => void) {
  const created = await api<{ id: string; url: string; headers: Record<string, string> }>(`/api/i/${code}/uploads`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ category, contentType: declaredType(file), size: file.size }),
  });
  report("uploading", 0);
  await put(created.url, created.headers, file, (f) => report("uploading", Math.round(f * 100)));
  report("processing", 100);
  await api(`/api/i/${code}/uploads/${created.id}/complete`, { method: "POST" });
}

/** Converts HEIC if needed, uploads straight to storage, finalises. Retries once on transient failure. */
export async function uploadPhoto(
  code: string,
  original: File,
  category: Category,
  report: (phase: Phase, pct: number) => void,
): Promise<void> {
  let file = original;
  if (isHeicLike(original)) {
    report("converting", 0);
    try {
      file = await toUploadableFile(original);
    } catch {
      throw new UploadError(sg.upload.errHeic, false);
    }
  }
  try {
    await attempt(code, file, category, report);
  } catch (e) {
    if (!(e instanceof UploadError) || !e.retryable) throw e;
    report("retrying", 0);
    await attempt(code, file, category, report);
  }
}

/** Runs `worker` over `items` with at most `limit` in flight. */
export async function runPool<T>(items: T[], limit: number, worker: (item: T, index: number) => Promise<void>) {
  let next = 0;
  const lanes = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      await worker(items[i], i);
    }
  });
  await Promise.all(lanes);
}
