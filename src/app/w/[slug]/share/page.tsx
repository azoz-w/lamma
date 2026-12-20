import Link from "next/link";
import { PageShell, Heading, buttonClass, EmptyState } from "@/components/ui";
import { db } from "@/lib/db";
import { requireBride } from "@/lib/bride";
import { formatDayMonthAr, photosNeedingShare } from "@/lib/bride-logic";
import { getOrigin } from "@/lib/origin";
import { inviteUrl, waLink } from "@/lib/wa";
import { launch } from "@/lib/strings/launch";
import { bride as t } from "@/lib/strings/bride";
import { ShareForm } from "./ShareForm";
import { Viewers, type PhotoViewers } from "./Viewers";

export default async function SharePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ shared?: string; reached?: string; groups?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const { wedding } = await requireBride(slug, `/w/${slug}/share`);
  const [groups, approved] = await Promise.all([
    db.group.findMany({
      where: { weddingId: wedding.id },
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { memberships: { where: { role: "GUEST" } } } } },
    }),
    db.photo.findMany({
      where: { weddingId: wedding.id, status: "APPROVED" },
      orderBy: { createdAt: "asc" },
      include: { shares: { select: { groupId: true } } },
    }),
  ]);
  // The bride's own previews are logged too; only guests' views count here.
  const views = await db.photoView.findMany({
    where: { photo: { weddingId: wedding.id, status: "APPROVED" }, userId: { not: wedding.brideId } },
    orderBy: { viewedAt: "desc" },
    select: { photoId: true, userId: true, viewedAt: true, user: { select: { name: true } } },
  });
  const viewersByPhoto = new Map<string, PhotoViewers>();
  for (const p of approved.filter((p) => p.shares.length > 0)) viewersByPhoto.set(p.id, { id: p.id, total: 0, viewers: [] });
  const perUser = new Map<string, PhotoViewers["viewers"][number]>();
  for (const v of views) {
    const entry = viewersByPhoto.get(v.photoId);
    if (!entry) continue;
    entry.total++;
    const k = `${v.photoId}:${v.userId}`;
    const u = perUser.get(k);
    if (u) u.count++;
    else {
      const row = { name: v.user.name, count: 1, last: v.viewedAt };
      perUser.set(k, row);
      entry.viewers.push(row);
    }
  }
  const pending = photosNeedingShare(
    approved.map((p) => ({ id: p.id, sharedGroupIds: p.shares.map((s) => s.groupId) })),
    groups.map((g) => g.id),
  );
  const shared = Number(sp.shared);
  const reached = Number(sp.reached);
  const origin = process.env.NEXT_PUBLIC_APP_URL || (await getOrigin());
  const justShared = shared > 0 ? groups.filter((g) => (sp.groups ?? "").split(",").includes(g.id)) : [];

  return (
    <PageShell className="gap-4 px-6">
      <div className="flex min-h-11 items-center">
        <Link href={`/w/${slug}/review`} className="text-sm text-plum">
          {t.share.back}
        </Link>
      </div>
      <div className="flex flex-col gap-1">
        <Heading className="text-[32px]">{t.share.title}</Heading>
        {pending.length > 0 && <p className="text-sm text-muted-strong">{t.share.count(pending.length)}</p>}
      </div>

      <p className="rounded-xl bg-plum-soft px-3.5 py-3 text-[13px] leading-relaxed text-muted-strong">
        {t.share.screenshotNote}
      </p>

      {shared > 0 && (
        <div className="flex flex-col gap-1.5 rounded-xl bg-success-soft px-3.5 py-3">
          <p className="text-[13px] leading-relaxed text-[#1F4D37]">{t.share.done(shared, reached)}</p>
          <Link href={`/w/${slug}/keep`} className="text-[13px] font-semibold text-success">
            {t.share.keepLink}
          </Link>
        </div>
      )}

      {justShared.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4" data-testid="share-wa">
          <p className="text-[15px] font-bold">{t.shareWa.title}</p>
          <p className="text-[13px] leading-relaxed text-muted-strong">{t.shareWa.body}</p>
          {justShared.map((g) => (
            <a
              key={g.id}
              href={waLink(t.shareWa.message(`${inviteUrl(origin, g.inviteCode)}/album`))}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClass("primary", "!min-h-11 text-sm")}
            >
              {t.shareWa.button(g.name)}
            </a>
          ))}
        </div>
      )}

      {pending.length === 0 ? (
        <div className="flex flex-col items-stretch gap-2">
          {approved.length === 0 ? (
            <EmptyState title={launch.empty.share.title} body={launch.empty.share.body} />
          ) : (
            <p className="text-sm text-muted-strong">{t.share.nothing}</p>
          )}
          <Link href={`/w/${slug}/review`} className="flex min-h-11 items-center text-sm font-semibold text-plum">
            {t.share.goReview}
          </Link>
        </div>
      ) : (
        <ShareForm
          slug={slug}
          photos={pending.map((p) => ({ id: p.id }))}
          groups={groups.map((g) => ({ id: g.id, name: g.name, count: g._count.memberships }))}
          expiresLabel={formatDayMonthAr(wedding.albumExpiresAt)}
        />
      )}
      <Viewers photos={[...viewersByPhoto.values()]} />
    </PageShell>
  );
}
