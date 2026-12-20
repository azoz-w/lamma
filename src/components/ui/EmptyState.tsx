import type { ReactNode } from "react";

export function EmptyState({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return (
    <div role="status" className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-input-line bg-white px-6 py-8 text-center">
      <svg aria-hidden width="40" height="40" viewBox="0 0 100 100" fill="#5B2A55" fillOpacity="0.85">
        <circle cx="50" cy="32" r="20" />
        <circle cx="33" cy="62" r="20" />
        <circle cx="67" cy="62" r="20" />
      </svg>
      <p className="text-base font-bold">{title}</p>
      <p className="text-sm leading-[1.8] text-muted-strong">{body}</p>
      {children}
    </div>
  );
}
