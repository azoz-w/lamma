"use client";

import { useActionState, useState } from "react";
import { Input } from "@/components/ui";
import { confirmationMatches } from "@/lib/wedding-logic";
import { bride as t } from "@/lib/strings/bride";
import { deleteWeddingAction, type DeleteState } from "./actions";

export function DeleteForm({ slug, brideName }: { slug: string; brideName: string }) {
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteWeddingAction, {});
  const [typed, setTyped] = useState("");
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="slug" value={slug} />
      <label htmlFor="confirm" className="text-sm font-semibold">
        {t.del.typeName(brideName)}
      </label>
      <Input id="confirm" name="confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
      {state.error && (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending || !confirmationMatches(typed, brideName)}
        className="min-h-[52px] rounded-xl bg-danger text-base font-semibold text-white disabled:opacity-40"
      >
        {t.del.confirmBtn}
      </button>
    </form>
  );
}
