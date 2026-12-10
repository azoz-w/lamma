"use client";

import { useActionState, useState } from "react";
import { Button, Input } from "@/components/ui";
import { sg } from "@/lib/strings/setup-guest";
import { addGroupAction, type FormState } from "../actions";

export function AddGroup({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(addGroupAction, {});
  if (!open) {
    return (
      <Button variant="secondary" onClick={() => setOpen(true)}>
        {sg.groups.addGroup}
      </Button>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="w" value={slug} />
      <Input name="name" placeholder={sg.groups.groupName} aria-label={sg.groups.groupName} maxLength={60} autoFocus />
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {sg.groups.add}
      </Button>
    </form>
  );
}
