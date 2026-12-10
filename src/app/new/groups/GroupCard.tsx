"use client";

import { useState } from "react";
import { Card } from "@/components/ui";
import { buttonClass } from "@/components/ui";
import { sg } from "@/lib/strings/setup-guest";

export function GroupCard(props: { name: string; joined: number; url: string; waHref: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(props.url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = props.url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-base font-bold">{props.name}</span>
        <span className="text-[13px] text-muted">{sg.groups.joined(props.joined)}</span>
      </div>
      <div className="flex gap-2">
        <a
          href={props.waHref}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClass("primary", "flex-1 !min-h-11 text-sm")}
        >
          {sg.groups.send}
        </a>
        <button type="button" onClick={copy} className={buttonClass("secondary", "flex-1 !min-h-11 text-sm")}>
          {copied ? sg.groups.copied : sg.groups.copy}
        </button>
      </div>
    </Card>
  );
}
