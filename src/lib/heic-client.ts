"use client";

/** Browser-side HEIC/HEIF to JPEG so the bytes sent to storage are always decodable by sharp. */
export const HEIC_JPEG_QUALITY = 0.92;

export function isHeicLike(file: { name: string; type: string }): boolean {
  return /^image\/hei[cf]$/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
}

const jpegName = (name: string) => name.replace(/\.[^.]+$/, "") + ".jpg";

async function viaCanvas(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file); // native decode: works in Safari, fails elsewhere
  try {
    const canvas = document.createElement("canvas");
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no 2d context");
    ctx.drawImage(bmp, 0, 0);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", HEIC_JPEG_QUALITY));
    if (!blob) throw new Error("toBlob failed");
    return blob;
  } finally {
    bmp.close();
  }
}

export async function toUploadableFile(file: File): Promise<File> {
  if (!isHeicLike(file)) return file;
  let blob: Blob;
  try {
    blob = await viaCanvas(file);
  } catch {
    const { heicTo } = await import("heic-to/csp");
    blob = await heicTo({ blob: file, type: "image/jpeg", quality: HEIC_JPEG_QUALITY });
  }
  return new File([blob], jpegName(file.name), { type: "image/jpeg", lastModified: file.lastModified });
}

/** MIME type to declare for a picked file (some browsers leave `type` empty). */
export function declaredType(file: File): string {
  if (file.type) return file.type.toLowerCase();
  const ext = file.name.split(".").pop()?.toLowerCase();
  return ({ jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", heif: "image/heif" } as Record<string, string>)[ext ?? ""] ?? "";
}
