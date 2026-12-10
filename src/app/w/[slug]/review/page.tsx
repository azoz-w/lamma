import Link from "next/link";
import { PageShell, Heading } from "@/components/ui";
import { db } from "@/lib/db";
import { requireBride } from "@/lib/bride";
import { bride as t } from "@/lib/strings/bride";
import { ReviewGrid } from "./ReviewGrid";

export default async function ReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ approved?: string; deleted?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const { wedding } = await requireBride(slug, `/w/${slug}/review`);
  const photos = await db.photo.findMany({
    where: { weddingId: wedding.id, status: "PENDING" },
    orderBy: { createdAt: "asc" },
    include: { uploader: { select: { name: true } } },
  });
  const approved = Number(sp.approved);
  const deleted = Number(sp.deleted);

  return (
    <PageShell className="gap-3.5 px-6">
      <div className="flex min-h-11 items-center">
        <Link href={`/w/${slug}`} className="text-sm text-plum">
          {t.review.home}
        </Link>
      </div>
      <div className="flex flex-col gap-1">
        <Heading className="text-[32px]">{t.review.title}</Heading>
        <p className="text-sm text-muted-strong">{t.review.hint}</p>
      </div>
      <ReviewGrid
        slug={slug}
        photos={photos.map((p) => ({ id: p.id, category: p.category, uploader: p.uploader.name ?? "—" }))}
      />
      {approved > 0 && (
        <div className="flex items-center justify-between gap-2.5 rounded-xl bg-success-soft px-3.5 py-3">
          <span className="text-[13px] text-[#1F4D37]">{t.review.approved(approved)}</span>
          <Link
            href={`/w/${slug}/share`}
            className="flex min-h-10 items-center rounded-[10px] bg-success px-3 text-[13px] font-semibold whitespace-nowrap text-white"
          >
            {t.review.shareThem}
          </Link>
        </div>
      )}
      {deleted > 0 && (
        <div className="rounded-xl bg-plum-soft px-3.5 py-3 text-[13px]">{t.review.deleted(deleted)}</div>
      )}
    </PageShell>
  );
}
