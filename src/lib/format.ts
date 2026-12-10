const dateFmt = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Dates are stored as UTC midnight. */
export const formatDate = (d: Date) => dateFmt.format(d);

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const arDigits = (s: string) => s.replace(/\d/g, (c) => AR_DIGITS[Number(c)]);

/** "20:00" -> "٨:٠٠ مساءً" */
export function formatTime(t: string | null | undefined): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t ?? "");
  if (!m) return "";
  const h = Number(m[1]);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return arDigits(`${h12}:${m[2]}`) + (h >= 12 ? " مساءً" : " صباحاً");
}

/** Whole days remaining (>= 0), rounded up. */
export function daysLeft(expires: Date, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((expires.getTime() - now.getTime()) / 86_400_000));
}
