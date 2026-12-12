import { signOutAction } from "@/lib/account-actions";
import { ar } from "@/lib/strings/ar";

/** Small sign-out link for guest pages (reuses the shared sign-out server action). */
export function GuestSignOut() {
  return (
    <form action={signOutAction} className="flex justify-center">
      <button type="submit" className="min-h-11 px-4 text-[13px] text-muted-strong">{ar.account.signOut}</button>
    </form>
  );
}
