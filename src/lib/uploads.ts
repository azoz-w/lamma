import { UnsupportedImageError, DISPLAY_MAX_WIDTH, THUMB_MAX_WIDTH, sanitizeOriginal, toResizedJpeg } from "@/lib/images";
import { MAX_UPLOAD_BYTES } from "@/lib/upload-validate";

/** A reserved upload slot that was never completed stops counting against quota after this. */
export const RESERVATION_TTL_MS = 60 * 60 * 1000;
export const PRESIGN_TTL_SEC = 10 * 60;

export const incomingKey = (weddingId: string, photoId: string) => `incoming/${weddingId}/${photoId}`;
export const originalKey = (weddingId: string, photoId: string) => `originals/${weddingId}/${photoId}`;
export const displayKeyFor = (weddingId: string, photoId: string) => `display/${weddingId}/${photoId}`;
export const thumbKeyFor = (weddingId: string, photoId: string) => `thumbs/${weddingId}/${photoId}`;

/** Quota check that counts bytes reserved by other in-flight uploads. */
export function fitsQuota(q: { used: bigint | number; reserved: bigint | number; size: number; limit: bigint | number }): boolean {
  return BigInt(q.used) + BigInt(q.reserved) + BigInt(q.size) <= BigInt(q.limit);
}

export type CompleteRejection = "missing" | "size" | "type" | "undecodable";

export class UploadRejected extends Error {
  constructor(public reason: CompleteRejection) {
    super(reason);
    this.name = "UploadRejected";
  }
}

/** Checks an incoming object's size against the reservation before it is downloaded. */
export function checkIncomingSize(actual: number | null, declared: number): void {
  if (actual === null) throw new UploadRejected("missing");
  if (actual <= 0 || actual > MAX_UPLOAD_BYTES || actual > declared) throw new UploadRejected("size");
}

export type ProcessedUpload = {
  original: Buffer;
  originalType: string;
  display: Buffer;
  thumb: Buffer;
  width: number;
  height: number;
};

/** EXIF/GPS strip + display copy + thumbnail. Throws UploadRejected("undecodable"). */
export async function processIncoming(raw: Buffer): Promise<ProcessedUpload> {
  if (raw.length > MAX_UPLOAD_BYTES) throw new UploadRejected("size");
  try {
    const o = await sanitizeOriginal(raw);
    const [display, thumb] = await Promise.all([
      toResizedJpeg(o.buffer, DISPLAY_MAX_WIDTH, 85),
      toResizedJpeg(o.buffer, THUMB_MAX_WIDTH, 80),
    ]);
    return { original: o.buffer, originalType: o.contentType, display, thumb, width: o.width, height: o.height };
  } catch (e) {
    if (e instanceof UnsupportedImageError) throw new UploadRejected("undecodable");
    throw e;
  }
}
