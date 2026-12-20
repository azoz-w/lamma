import { albumExpiry } from "@/lib/codes";

/**
 * Data for updating a wedding's details. `albumExpiresAt` is recomputed (date + 1 month, the same rule
 * as at creation) only when the date actually changed, so an album the bride ended early stays ended
 * when she merely edits the venue.
 */
export function detailsUpdateData(
  input: { brideName: string; date: Date; time: string | null; venue: string | null; city: string | null },
  current: { date: Date; albumExpiresAt: Date },
) {
  const dateChanged = input.date.getTime() !== current.date.getTime();
  return { ...input, albumExpiresAt: dateChanged ? albumExpiry(input.date) : current.albumExpiresAt };
}

export type GroupDeleteDecision = { ok: true } | { ok: false; reason: "has-guests" | "last-group" };

/**
 * Deleting a group is BLOCKED while guests belong to it, instead of moving them to "كل الضيفات".
 * Moving silently changes what each guest can see (photos shared only with the old group would vanish
 * for her, and she'd start seeing the other group's photos) and she never chose it. The bride can
 * regenerate links or share elsewhere first; an empty group is safe to remove. The last group can't
 * be deleted (new guests need a group to join). The bride's own membership doesn't block deletion:
 * the caller moves it to another group.
 */
export function decideGroupDelete(guestCount: number, groupCount: number): GroupDeleteDecision {
  if (groupCount <= 1) return { ok: false, reason: "last-group" };
  if (guestCount > 0) return { ok: false, reason: "has-guests" };
  return { ok: true };
}

/** Move `id` one step earlier/later; returns the new order (unchanged at the ends / unknown id). */
export function moveId(ids: string[], id: string, dir: "up" | "down"): string[] {
  const i = ids.indexOf(id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= ids.length) return ids;
  const out = [...ids];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

const norm = (s: string) =>
  s
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0640]/g, "") // tashkeel + kashida
    .replace(/\s+/g, " ")
    .trim();

/** Typed confirmation for deleting a wedding: must equal the bride's name (ignoring spacing/diacritics). */
export function confirmationMatches(typed: string, brideName: string): boolean {
  const a = norm(typed);
  return a.length > 0 && a === norm(brideName);
}

export function isAlbumExpired(expiresAt: Date, now: Date = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

/** Whole days until the album expires (0 once expired). */
export function albumDaysLeft(expiresAt: Date, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((expiresAt.getTime() - now.getTime()) / 86_400_000));
}
