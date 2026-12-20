"use client";

import { useActionState, useState } from "react";
import { Card, Input, buttonClass } from "@/components/ui";
import { bride as t } from "@/lib/strings/bride";
import { sg } from "@/lib/strings/setup-guest";
import {
  deleteGroupAction,
  moveGroupAction,
  regenerateLinkAction,
  renameGroupAction,
  type GroupState,
} from "./actions";

type Props = {
  slug: string;
  id: string;
  name: string;
  joined: number;
  url: string;
  waHref: string;
  first: boolean;
  last: boolean;
};

const small = "min-h-11 px-2.5 text-sm";

export function GroupRow(p: Props) {
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState<"" | "rename" | "regen" | "delete">("");
  const [rn, renameAction, renaming] = useActionState<GroupState, FormData>(
    async (s, fd) => {
      const r = await renameGroupAction(s, fd);
      if (r.ok) setMode("");
      return r;
    },
    {},
  );
  const [rg, regenAction, regening] = useActionState<GroupState, FormData>(
    async (s, fd) => {
      const r = await regenerateLinkAction(s, fd);
      setMode("");
      return r;
    },
    {},
  );
  const [dl, deleteAction, deleting] = useActionState<GroupState, FormData>(
    async (s, fd) => {
      const r = await deleteGroupAction(s, fd);
      if (r.error) setMode("");
      return r;
    },
    {},
  );
  const hidden = (
    <>
      <input type="hidden" name="slug" value={p.slug} />
      <input type="hidden" name="groupId" value={p.id} />
    </>
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(p.url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = p.url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Card className="flex flex-col gap-3" data-testid="group-row">
      <div className="flex items-center justify-between gap-2">
        <span className="text-base font-bold" data-testid="group-name">
          {p.name}
        </span>
        <span className="text-[13px] text-muted">
          {sg.groups.joined(p.joined)}
        </span>
      </div>
      <p
        dir="ltr"
        className="truncate text-start text-xs text-muted"
        data-testid="group-url"
      >
        {p.url}
      </p>
      <div className="flex gap-2">
        <a
          href={p.waHref}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass("primary", "flex-1 !min-h-11 text-sm")}
        >
          {t.groupsPage.wa}
        </a>
        <button
          type="button"
          onClick={copy}
          className={buttonClass("secondary", "flex-1 !min-h-11 text-sm")}
        >
          {copied ? t.groupsPage.copied : t.groupsPage.copy}
        </button>
      </div>

      {mode === "rename" && (
        <form action={renameAction} className="flex gap-2">
          {hidden}
          <Input
            name="name"
            defaultValue={p.name}
            aria-label={t.groupsPage.name}
            maxLength={60}
            autoFocus
          />
          <button
            type="submit"
            disabled={renaming}
            className={buttonClass("primary", "!min-h-[52px] text-sm")}
          >
            {t.groupsPage.save}
          </button>
        </form>
      )}
      {mode === "regen" && (
        <form action={regenAction} className="flex flex-col gap-2">
          {hidden}
          <p className="text-[13px] leading-relaxed text-danger">
            {t.groupsPage.regenConfirm}
          </p>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={regening}
              className={`${small} rounded-[10px] bg-danger font-semibold text-white`}
            >
              {t.groupsPage.regenYes}
            </button>
            <button
              type="button"
              onClick={() => setMode("")}
              className={`${small} text-plum`}
            >
              {t.groupsPage.cancel}
            </button>
          </div>
        </form>
      )}
      {mode === "delete" && (
        <form action={deleteAction} className="flex flex-col gap-2">
          {hidden}
          <p className="text-[13px] text-danger">
            {t.groupsPage.removeConfirm}
          </p>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={deleting}
              className={`${small} rounded-[10px] bg-danger font-semibold text-white`}
            >
              {t.groupsPage.removeYes}
            </button>
            <button
              type="button"
              onClick={() => setMode("")}
              className={`${small} text-plum`}
            >
              {t.groupsPage.cancel}
            </button>
          </div>
        </form>
      )}
      {[rn.error, dl.error].filter(Boolean).map((e) => (
        <p
          key={e}
          role="alert"
          className="text-[13px] leading-relaxed text-danger"
        >
          {e}
        </p>
      ))}
      {rg.ok && (
        <p role="status" className="text-[13px] text-success">
          {rg.ok}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-1 border-t border-line pt-1">
        <button
          type="button"
          onClick={() => setMode("rename")}
          className={`${small} text-plum`}
        >
          {t.groupsPage.rename}
        </button>
        <button
          type="button"
          onClick={() => setMode("regen")}
          className={`${small} text-plum`}
        >
          {t.groupsPage.regenerate}
        </button>
        <button
          type="button"
          onClick={() => setMode("delete")}
          className={`${small} text-danger`}
        >
          {t.groupsPage.remove}
        </button>
        <div className="ms-auto flex">
          <form action={moveGroupAction}>
            {hidden}
            <input type="hidden" name="dir" value="up" />
            <button
              type="submit"
              disabled={p.first}
              aria-label={t.groupsPage.up}
              className={`${small} text-plum disabled:opacity-30`}
            >
              ↑
            </button>
          </form>
          <form action={moveGroupAction}>
            {hidden}
            <input type="hidden" name="dir" value="down" />
            <button
              type="submit"
              disabled={p.last}
              aria-label={t.groupsPage.down}
              className={`${small} text-plum disabled:opacity-30`}
            >
              ↓
            </button>
          </form>
        </div>
      </div>
    </Card>
  );
}
