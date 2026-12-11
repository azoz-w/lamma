import Link from "next/link";
import { Button } from "@/components/ui";
import { sg } from "@/lib/strings/setup-guest";
import { consentAction } from "../actions";

export function ConsentGate({ code }: { code: string }) {
  const u = sg.upload;
  return (
    <form action={consentAction.bind(null, code)} className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
      <p className="text-[15px] font-bold">{u.consentTitle}</p>
      <p className="text-sm leading-[1.7] text-muted-strong">{u.consentBody}</p>
      <Link href="/privacy" target="_blank" className="min-h-11 text-sm font-semibold text-plum underline">
        {u.consentPolicy}
      </Link>
      <label className="flex items-center gap-2.5 text-sm">
        <input type="checkbox" name="consent" required className="size-5 accent-plum" />
        {u.consentCheck}
      </label>
      <Button type="submit">{u.consentButton}</Button>
    </form>
  );
}
