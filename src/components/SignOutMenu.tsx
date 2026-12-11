import { signOutAction, signOutEverywhereAction } from "@/lib/account-actions";
import { ar } from "@/lib/strings/ar";

export function SignOutMenu() {
  return (
    <div className="flex flex-col gap-1 border-t border-line pt-3">
      <form action={signOutAction}>
        <button type="submit" className="min-h-11 text-sm text-plum">{ar.account.signOut}</button>
      </form>
      <form action={signOutEverywhereAction} className="flex flex-col">
        <button type="submit" className="min-h-11 self-start text-sm text-danger">{ar.account.signOutEverywhere}</button>
        <span className="text-xs text-muted">{ar.account.signOutEverywhereHint}</span>
      </form>
    </div>
  );
}
