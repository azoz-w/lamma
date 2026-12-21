import Link from "next/link";
import { PageShell, Heading, Card } from "@/components/ui";
import { BrideNav } from "@/components/BrideNav";
import { db } from "@/lib/db";
import { requireBride } from "@/lib/bride";
import { albumDaysLeft, isAlbumExpired } from "@/lib/wedding-logic";
import { arDigits, daysUntil, storageLabelAr, storagePercent } from "@/lib/bride-logic";
import { bride as t } from "@/lib/strings/bride";
import { guests as gs } from "@/lib/strings/guests";

export default async function Dashboard({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { wedding } = await requireBride(slug, `/w/${slug}`);

  const [groups, pendingCount, pendingUploaders, rsvpYes, memberCount, sharedPhotos] = await Promise.all([
    db.group.findMany({
      where: { weddingId: wedding.id },
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { memberships: { where: { role: "GUEST" } } } } },
    }),
    db.photo.count({ where: { weddingId: wedding.id, status: "PENDING" } }),
    db.photo.groupBy({ by: ["uploaderId"], where: { weddingId: wedding.id, status: "PENDING" } }),
    db.membership.count({ where: { weddingId: wedding.id, role: "GUEST", rsvp: "YES" } }),
    db.membership.count({ where: { weddingId: wedding.id, role: "GUEST" } }),
    db.photo.count({ where: { weddingId: wedding.id, status: "APPROVED", shares: { some: {} } } }),
  ]);

  const days = daysUntil(wedding.date);
  const used = Number(wedding.storageUsedBytes);
  const limit = Number(wedding.storageLimitBytes);

  return (
    <PageShell className="gap-4 px-6">
      <div className="flex flex-col gap-1">
        <p className="text-[13px] text-muted">
          {days >= 0 ? t.dash.daysBefore(days) : isAlbumExpired(wedding.albumExpiresAt) ? t.dash.albumEnded : t.dash.after}
          {days < 0 && !isAlbumExpired(wedding.albumExpiresAt) && ` · ${t.dash.albumLeft(albumDaysLeft(wedding.albumExpiresAt))}`}
        </p>
        <Heading className="text-4xl">{t.dash.hello(wedding.brideName)}</Heading>
      </div>

      <Link
        href={`/w/${slug}/review`}
        className="flex flex-col gap-2.5 rounded-2xl bg-plum px-5 py-[18px] text-white no-underline"
      >
        <span className="text-sm text-[#E8DDE6]">{t.dash.pending}</span>
        {pendingCount > 0 ? (
          <>
            <span className="text-3xl leading-none font-semibold">{t.dash.photoCount(pendingCount)}</span>
            <span className="text-[13px] text-[#E8DDE6]">{t.dash.fromGuests(pendingUploaders.length)}</span>
          </>
        ) : (
          <span className="text-[15px]">{t.dash.nonePending}</span>
        )}
        <span className="mt-1 self-start rounded-[10px] bg-white px-3.5 py-2 text-sm font-semibold text-plum">
          {t.dash.review}
        </span>
      </Link>

      <div className="grid grid-cols-2 gap-2.5">
        <Card className="flex flex-col gap-1 rounded-[14px] px-4 py-3.5">
          <span className="text-xs text-muted">{t.dash.rsvp}</span>
          <span className="text-[22px] font-semibold">
            {arDigits(rsvpYes)}{" "}
            <span className="text-[13px] font-normal text-muted">{t.dash.ofTotal(memberCount)}</span>
          </span>
        </Card>
        <Card className="flex flex-col gap-1 rounded-[14px] px-4 py-3.5">
          <span className="text-xs text-muted">{t.dash.sharedCount}</span>
          <span className="text-[22px] font-semibold">{arDigits(sharedPhotos)}</span>
        </Card>
      </div>

      {days >= 0 && (
        <p className="text-xs text-muted" data-testid="album-expiry">
          {isAlbumExpired(wedding.albumExpiresAt) ? t.dash.albumEnded : t.dash.albumLeft(albumDaysLeft(wedding.albumExpiresAt))}
        </p>
      )}

      <Card className="flex flex-col gap-2 rounded-[14px] px-4 py-3.5">
        <div className="flex justify-between text-[13px]">
          <span className="font-semibold">{t.dash.storage}</span>
          <span className="text-muted">{storageLabelAr(used, limit)}</span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={storagePercent(used, limit)}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-2 overflow-hidden rounded bg-[#EFE7DF]"
        >
          <div className="h-full bg-gold" style={{ width: `${storagePercent(used, limit)}%` }} />
        </div>
      </Card>

      <div className="flex flex-col gap-2">
        <p className="text-[15px] font-semibold">{t.dash.groups}</p>
        {groups.map((g) => (
          <div
            key={g.id}
            className="flex min-h-12 items-center justify-between rounded-xl border border-line bg-white px-4 text-sm"
          >
            <span>{g.name}</span>
            <span className="text-muted">{t.dash.guestCount(g._count.memberships)}</span>
          </div>
        ))}
      </div>

      <Link href={`/w/${slug}/groups`} className="flex min-h-11 items-center text-sm text-plum">
        {t.dash.manageGroups}
      </Link>
      <Link href={`/w/${slug}/guests`} className="flex min-h-11 items-center text-sm text-plum">
        {gs.open}
      </Link>
      <Link href={`/w/${slug}/settings`} className="flex min-h-11 items-center text-sm text-plum">
        {t.dash.settings}
      </Link>
      <Link href={`/w/${slug}/keep`} className="flex min-h-11 items-center text-sm text-plum">
        {t.dash.keep}
      </Link>

      <div className="flex-1" />
      <BrideNav slug={slug} active="home" />
    </PageShell>
  );
}
