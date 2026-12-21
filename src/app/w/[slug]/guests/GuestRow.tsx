"use client";

import { useActionState, useState } from "react";
import { Card } from "@/components/ui";
import { guests as t } from "@/lib/strings/guests";
import { moveGuestAction, removeGuestAction, type GuestState } from "./actions";

type Props = {
  slug: string;
  membershipId: string;
  name: string;
  phone: string;
  groupId: string;
  rsvp: string;
  uploads: number;
  groups: { id: string; name: string }[];
};

const small = "min-h-11 px-2.5 text-sm";

export function GuestRow(p: Props) {
  const [confirming, setConfirming] = useState(false);
  const [mv, moveAction, moving] = useActionState<GuestState, FormData>(moveGuestAction, {});
  const [rm, removeAction, removing] = useActionState<GuestState, FormData>(removeGuestAction, {});
  const hidden = (
    <>
      <input type="hidden" name="slug" value={p.slug} />
      <input type="hidden" name="membershipId" value={p.membershipId} />
    </>
  );
  return (
    <Card className="flex flex-col gap-3" data-testid="guest-row">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-base font-bold" data-testid="guest-name">
            {p.name}
          </span>
          <span dir="ltr" className="text-start text-xs text-muted">
            {p.phone}
          </span>
        </div>
        <span className="flex-none text-[13px] text-muted">{t.rsvp[p.rsvp]}</span>
      </div>
      <p className="text-[13px] text-muted-strong">{t.uploads(p.uploads)}</p>

      <form action={moveAction} className="flex items-center gap-2">
        {hidden}
        <select
          name="groupId"
          defaultValue={p.groupId}
          aria-label={t.groupLabel}
          className="min-h-11 min-w-0 flex-1 rounded-xl border-[1.5px] border-input-line bg-white px-3 text-sm"
        >
          {p.groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={moving}
          className="min-h-11 rounded-xl border-[1.5px] border-plum px-3 text-sm font-semibold text-plum disabled:opacity-50"
        >
          {t.move}
        </button>
      </form>

      {confirming ? (
        <form action={removeAction} className="flex flex-col gap-2">
          {hidden}
          <p className="text-[13px] leading-relaxed text-danger">{t.removeConfirm(p.name)}</p>
          <div className="flex gap-2">
            <button type="submit" disabled={removing} className={`${small} rounded-[10px] bg-danger font-semibold text-white`}>
              {t.removeYes}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className={`${small} text-plum`}>
              {t.cancel}
            </button>
          </div>
        </form>
      ) : (
        <div className="border-t border-line pt-1">
          <button type="button" onClick={() => setConfirming(true)} className={`${small} text-danger`}>
            {t.remove}
          </button>
        </div>
      )}
      {[mv.error, rm.error].filter(Boolean).map((e) => (
        <p key={e} role="alert" className="text-[13px] text-danger">
          {e}
        </p>
      ))}
      {mv.ok && (
        <p role="status" className="text-[13px] text-success">
          {mv.ok}
        </p>
      )}
    </Card>
  );
}