const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const DAY_MS = 86_400_000;

/** Western digits to Arabic-Indic digits. */
export function arDigits(input: number | string): string {
  return String(input).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
}

/** Number with Arabic digits and decimal separator, at most `maxFraction` decimals. */
export function arNumber(n: number, maxFraction = 1): string {
  const rounded = Number(n.toFixed(maxFraction));
  return arDigits(String(rounded)).replace(".", "٫");
}

/** Human size in Arabic: كيلوبايت / ميجابايت / جيجابايت. */
export function formatBytesAr(bytes: number): string {
  const KB = 1024;
  const MB = KB * 1024;
  const GB = MB * 1024;
  if (bytes >= GB) return `${arNumber(bytes / GB)} جيجابايت`;
  if (bytes >= MB) return `${arNumber(bytes / MB)} ميجابايت`;
  return `${arNumber(Math.max(0, Math.ceil(bytes / KB)), 0)} كيلوبايت`;
}

/** e.g. "١٫٢ من ٥ جيجابايت" */
export function storageLabelAr(used: number, limit: number): string {
  const GB = 1024 ** 3;
  return `${arNumber(used / GB)} من ${arNumber(limit / GB, 0)} جيجابايت`;
}

export function storagePercent(used: number, limit: number): number {
  if (limit <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((used / limit) * 100)));
}

/** Whole days from `now` to the wedding date (UTC calendar days). Negative once passed. */
export function daysUntil(date: Date, now: Date = new Date()): number {
  const a = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const b = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((a - b) / DAY_MS);
}

/** Gregorian day + month in Arabic, e.g. "١٨ مارس". */
export function formatDayMonthAr(date: Date): string {
  return new Intl.DateTimeFormat("ar-u-ca-gregory-nu-arab", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(date);
}

export type SharablePhoto = { id: string; sharedGroupIds: string[] };

/** Approved photos not yet shared with every group. */
export function photosNeedingShare<T extends SharablePhoto>(photos: T[], allGroupIds: string[]): T[] {
  return photos.filter((p) => allGroupIds.some((g) => !p.sharedGroupIds.includes(g)));
}

/** Distinct guests (non-bride) in the chosen groups. */
export function guestsReached(
  members: { userId: string; groupId: string; role: "BRIDE" | "GUEST" }[],
  groupIds: string[],
): number {
  const set = new Set<string>();
  for (const m of members) if (m.role === "GUEST" && groupIds.includes(m.groupId)) set.add(m.userId);
  return set.size;
}

/** photo x group pairs to insert, skipping pairs that already exist. */
export function newShareRows(
  photos: SharablePhoto[],
  photoIds: string[],
  groupIds: string[],
): { photoId: string; groupId: string }[] {
  const byId = new Map(photos.map((p) => [p.id, p]));
  const rows: { photoId: string; groupId: string }[] = [];
  for (const photoId of new Set(photoIds)) {
    const p = byId.get(photoId);
    if (!p) continue;
    for (const groupId of new Set(groupIds)) {
      if (!p.sharedGroupIds.includes(groupId)) rows.push({ photoId, groupId });
    }
  }
  return rows;
}

export function waThanksLink(message: string, landingUrl: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`${message}\n${landingUrl}`)}`;
}

export const CATEGORY_FOLDER = { PREP: "التجهيز", PARTY: "الحفل", AFTER: "بعد الحفل" } as const;

const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};
export function extFor(contentType: string, storageKey: string): string {
  return EXT[contentType] ?? (storageKey.split(".").pop() || "jpg");
}

export function isExpired(expiresAt: Date, now: Date = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

/** "قبل ٣ ساعات" style relative time in Arabic with Arabic digits. */
export function arRelativeTime(then: Date, now: Date = new Date()): string {
  const s = Math.max(0, Math.floor((now.getTime() - then.getTime()) / 1000));
  if (s < 60) return "الآن";
  const unit = (n: number, one: string, two: string, few: string, many: string) =>
    `قبل ${n === 1 ? one : n === 2 ? two : `${arDigits(n)} ${n <= 10 ? few : many}`}`;
  const m = Math.floor(s / 60);
  if (m < 60) return unit(m, "دقيقة", "دقيقتين", "دقائق", "دقيقة");
  const h = Math.floor(m / 60);
  if (h < 24) return unit(h, "ساعة", "ساعتين", "ساعات", "ساعة");
  const d = Math.floor(h / 24);
  if (d < 30) return unit(d, "يوم", "يومين", "أيام", "يوماً");
  const mo = Math.floor(d / 30);
  return unit(mo, "شهر", "شهرين", "أشهر", "شهراً");
}
