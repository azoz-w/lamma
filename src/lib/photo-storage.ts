import * as storage from "@/lib/storage";

/** Deletes every stored object (original, display copy, thumbnail) of a photo; never throws. */
export async function deletePhotoObjects(p: { storageKey: string; displayKey?: string | null; thumbKey?: string | null }) {
  const keys = [p.storageKey, p.displayKey, p.thumbKey].filter((k): k is string => !!k);
  await Promise.all(keys.map((k) => storage.delete(k).catch((e) => console.error("delete failed", k, e))));
}
