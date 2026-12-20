/** Public site origin: NEXT_PUBLIC_APP_URL, else Vercel's production domain, else localhost. */
export function appUrl(env: Record<string, string | undefined> = process.env): URL {
  const explicit = env.NEXT_PUBLIC_APP_URL?.trim();
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const raw = explicit || (vercel ? `https://${vercel}` : "http://localhost:3000");
  try {
    return new URL(/^https?:\/\//.test(raw) ? raw : `https://${raw}`);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export function supportEmail(env: Record<string, string | undefined> = process.env): string | null {
  const e = env.SUPPORT_EMAIL?.trim();
  return e ? e : null;
}

/** wa.me link for SUPPORT_WHATSAPP (digits only, international format), or null if unset. */
export function supportWhatsappUrl(text: string, env: Record<string, string | undefined> = process.env): string | null {
  const digits = (env.SUPPORT_WHATSAPP ?? "").replace(/\D/g, "");
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
