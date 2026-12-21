export type GuestRow = { id: string; groupId: string };

/** Guests of one group, or all when `groupId` is empty or not one of the wedding's groups. */
export function filterGuestsByGroup<T extends GuestRow>(rows: T[], groupId: string | undefined, groupIds: string[]): T[] {
  if (!groupId || !groupIds.includes(groupId)) return rows;
  return rows.filter((r) => r.groupId === groupId);
}