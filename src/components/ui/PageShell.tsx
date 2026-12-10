import type { ReactNode } from "react";

export function PageShell({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div dir="rtl" className="min-h-dvh bg-ground text-ink">
      <main className={`mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-6 px-7 py-6 ${className}`}>
        {children}
      </main>
    </div>
  );
}
