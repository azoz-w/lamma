export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
export const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"] as const;
export const CATEGORIES = ["PREP", "PARTY", "AFTER"] as const;
export type Category = (typeof CATEGORIES)[number];

export type UploadError = "type" | "size" | "empty" | "full";

export function validateUpload(
  file: { type: string; size: number },
  storage?: { used: bigint | number; limit: bigint | number },
): UploadError | null {
  if (file.size <= 0) return "empty";
  if (!(ALLOWED_TYPES as readonly string[]).includes(file.type.toLowerCase())) return "type";
  if (file.size > MAX_UPLOAD_BYTES) return "size";
  if (storage && BigInt(storage.used) + BigInt(file.size) > BigInt(storage.limit)) return "full";
  return null;
}

export function parseCategory(v: unknown): Category | null {
  return (CATEGORIES as readonly string[]).includes(String(v)) ? (v as Category) : null;
}
