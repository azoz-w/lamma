/**
 * Where a signed-in user goes from `/`: straight to her dashboard if she is the bride of exactly one
 * wedding and a guest of none; anyone else (guest, several weddings, nothing yet) gets the account page.
 */
export function homeDestination(brideSlugs: string[], guestMembershipCount: number): string {
  if (brideSlugs.length === 1 && guestMembershipCount === 0) return `/w/${brideSlugs[0]}`;
  return "/me";
}