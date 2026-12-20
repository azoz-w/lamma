import { launch } from "@/lib/strings/launch";
import { PageShell } from "./PageShell";

/** Loading skeleton shared by loading.tsx files. `grid` shows a photo-grid placeholder. */
export function PageSkeleton({ grid = true }: { grid?: boolean }) {
  return (
    <PageShell className="gap-5" >
      <span className="sr-only" role="status">{launch.loading}</span>
      <div aria-hidden className="h-6 w-24 animate-pulse rounded-lg bg-plum-soft" />
      <div aria-hidden className="h-10 w-3/4 animate-pulse rounded-lg bg-plum-soft" />
      <div aria-hidden className="h-4 w-1/2 animate-pulse rounded-lg bg-plum-soft" />
      {grid ? (
        <div aria-hidden className="grid grid-cols-3 gap-1.5">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="aspect-square animate-pulse rounded-lg bg-plum-soft" />
          ))}
        </div>
      ) : (
        <div aria-hidden className="h-40 animate-pulse rounded-2xl bg-plum-soft" />
      )}
    </PageShell>
  );
}
