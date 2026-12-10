const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";
const EXT_ARABIC_INDIC = "۰۱۲۳۴۵۶۷۸۹";

function toAsciiDigits(s: string): string {
  return s.replace(/[٠-٩۰-۹]/g, (c) => {
    const i = ARABIC_INDIC.indexOf(c);
    return String(i >= 0 ? i : EXT_ARABIC_INDIC.indexOf(c));
  });
}

/** Normalise a Saudi mobile number to E.164 (+9665XXXXXXXX). Returns null if invalid. */
export function normalizePhone(input: string): string | null {
  let s = toAsciiDigits(input).replace(/[\s\-().]/g, "");
  if (s.startsWith("+")) s = s.slice(1);
  if (s.startsWith("00")) s = s.slice(2);
  if (s.startsWith("966")) s = s.slice(3);
  if (s.startsWith("0")) s = s.slice(1);
  if (!/^5\d{8}$/.test(s)) return null;
  return `+966${s}`;
}

/** +966501234567 -> 050•••4567 */
export function maskPhone(e164: string): string {
  const m = /^\+966(5\d{8})$/.exec(e164);
  if (!m) return e164.slice(0, 3) + "•••" + e164.slice(-4);
  const local = "0" + m[1];
  return `${local.slice(0, 3)}•••${local.slice(-4)}`;
}
