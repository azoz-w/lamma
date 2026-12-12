import { arRelativeTime } from "@/lib/bride-logic";
import { bride as t } from "@/lib/strings/bride";

export type PhotoViewers = {
  id: string;
  total: number;
  viewers: { name: string | null; count: number; last: Date }[];
};

/** Shared photos with their view counts; tapping one (native <details>) lists who viewed and when. */
export function Viewers({ photos }: { photos: PhotoViewers[] }) {
  const now = new Date();
  return (
    <section aria-labelledby="viewers-title" className="flex flex-col gap-2.5 border-t border-line pt-4">
      <div className="flex flex-col gap-1">
        <h2 id="viewers-title" className="text-lg font-semibold">{t.viewers.title}</h2>
        <p className="text-[13px] text-muted-strong">{t.viewers.hint}</p>
      </div>
      {photos.length === 0 && <p className="text-sm text-muted-strong">{t.viewers.none}</p>}
      <ul className="flex flex-col gap-2">
        {photos.map((p, i) => (
          <li key={p.id} className="rounded-xl border border-line bg-white">
            <details>
              <summary className="flex min-h-14 cursor-pointer items-center gap-3 px-3 py-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/photos/${p.id}/view`} alt="" loading="lazy" className="size-10 rounded-lg object-cover" />
                <span className="flex-1 text-sm">{t.share.photoLabel(i + 1)}</span>
                <span className="text-[13px] font-semibold text-plum">{t.viewers.count(p.total)}</span>
              </summary>
              <ul className="flex flex-col gap-1 border-t border-line px-3 py-2">
                {p.viewers.length === 0 && <li className="py-1 text-[13px] text-muted-strong">{t.viewers.nobody}</li>}
                {p.viewers.map((v, j) => (
                  <li key={j} className="flex items-center justify-between gap-2 py-1 text-[13px]">
                    <span>
                      {v.name ?? t.viewers.unnamed}
                      {v.count > 1 && <span className="text-muted"> · {t.viewers.times(v.count)}</span>}
                    </span>
                    <span className="text-muted">{arRelativeTime(v.last, now)}</span>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
