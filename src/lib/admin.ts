import { normalizePhone } from "@/lib/phone";

/** Normalised phones listed in ADMIN_PHONES (comma-separated). Invalid entries are ignored. */
export function adminPhones(env: Record<string, string | undefined> = process.env): string[] {
  return (env.ADMIN_PHONES ?? "")
    .split(",")
    .map((s) => normalizePhone(s.trim()))
    .filter((p): p is string => p !== null);
}

export function isAdminPhone(phone: string | null | undefined, env: Record<string, string | undefined> = process.env): boolean {
  if (!phone) return false;
  const n = normalizePhone(phone);
  return n !== null && adminPhones(env).includes(n);
}
