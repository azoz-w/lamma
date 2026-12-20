"use client";

import { useActionState, useState } from "react";
import { Button, Input } from "@/components/ui";
import { bride as t } from "@/lib/strings/bride";
import { addGroupAction, type GroupState } from "./actions";

export function AddGroup({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<GroupState, FormData>(async (s, fd) => {
    const r = await addGroupAction(s, fd);
    if (!r.error) setOpen(false);
    return r;
  }, {});
  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {t.groupsPage.add}
      </Button>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="slug" value={slug} />
      <Input name="name" placeholder={t.groupsPage.name} aria-label={t.groupsPage.name} maxLength={60} autoFocus />
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {t.groupsPage.addSubmit}
      </Button>
    </form>
  );
}
