import sharp from "sharp";

export class UnsupportedImageError extends Error {
  constructor(message = "تعذّر قراءة هذه الصورة. جرّبي صيغة JPEG أو PNG.") {
    super(message);
    this.name = "UnsupportedImageError";
  }
}

export type ImageMeta = { width: number; height: number; format: string };

export async function readMeta(buffer: Buffer): Promise<ImageMeta> {
  try {
    const m = await sharp(buffer).metadata();
    if (!m.width || !m.height) throw new Error("no dimensions");
    return { width: m.width, height: m.height, format: m.format ?? "unknown" };
  } catch {
    throw new UnsupportedImageError();
  }
}

export type SanitizedImage = { buffer: Buffer; width: number; height: number; contentType: string };

/**
 * Re-encodes an upload without EXIF/GPS/XMP metadata. Orientation is applied to the pixels
 * (rotate), full resolution and high quality are kept, and the ICC colour profile is kept
 * (it carries no personal data) so wide-gamut photos don't shift colour.
 */
export async function sanitizeOriginal(buffer: Buffer): Promise<SanitizedImage> {
  try {
    const format = (await sharp(buffer).metadata()).format;
    let img = sharp(buffer).rotate().keepIccProfile();
    let contentType: string;
    if (format === "png") {
      img = img.png({ compressionLevel: 9 });
      contentType = "image/png";
    } else if (format === "webp") {
      img = img.webp({ quality: 95 });
      contentType = "image/webp";
    } else {
      // jpeg, and heic/heif (re-encoded to JPEG so every viewer can open the original)
      img = img.jpeg({ quality: 95, chromaSubsampling: "4:4:4" });
      contentType = "image/jpeg";
    }
    const { data, info } = await img.toBuffer({ resolveWithObject: true });
    return { buffer: data, width: info.width, height: info.height, contentType };
  } catch {
    throw new UnsupportedImageError();
  }
}

export const DISPLAY_MAX_WIDTH = 1600;
export const THUMB_MAX_WIDTH = 480;

/** Un-watermarked JPEG copy no wider than `maxWidth` (applies EXIF rotation, drops metadata). */
export async function toResizedJpeg(buffer: Buffer, maxWidth: number, quality = 85): Promise<Buffer> {
  try {
    return await sharp(buffer)
      .rotate()
      .resize({ width: maxWidth, withoutEnlargement: true })
      .jpeg({ quality })
      .toBuffer();
  } catch {
    throw new UnsupportedImageError();
  }
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Resized JPEG with `label` repeated diagonally at low opacity. Applies EXIF rotation. */
export async function toWatermarkedJpeg(buffer: Buffer, label: string, maxWidth = 1600): Promise<Buffer> {
  try {
    const base = await sharp(buffer)
      .rotate()
      .resize({ width: maxWidth, withoutEnlargement: true })
      .toBuffer({ resolveWithObject: true });
    const { width, height } = base.info;
    const fontSize = Math.max(18, Math.round(width / 22));
    const stepX = fontSize * Math.max(8, label.length * 0.7);
    const stepY = fontSize * 4;
    const diag = Math.ceil(Math.hypot(width, height));
    const texts: string[] = [];
    for (let y = -diag; y < diag * 2; y += stepY) {
      for (let x = -diag; x < diag * 2; x += stepX) {
        texts.push(`<text x="${x}" y="${y}">${esc(label)}</text>`);
      }
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
<g transform="rotate(-30 ${width / 2} ${height / 2})" font-family="'IBM Plex Sans Arabic','Noto Sans Arabic','DejaVu Sans',sans-serif" font-size="${fontSize}" font-weight="600" text-anchor="middle" fill="#ffffff" fill-opacity="0.32" stroke="#000000" stroke-opacity="0.18" stroke-width="1">${texts.join("")}</g></svg>`;
    return await sharp(base.data)
      .composite([{ input: Buffer.from(svg), top: 0, left: 0 }])
      .jpeg({ quality: 82 })
      .toBuffer();
  } catch {
    throw new UnsupportedImageError();
  }
}
