import Link from "next/link";
import { redirect } from "next/navigation";
import { FeedbackLink } from "@/components/FeedbackLink";
import { GuestSignOut } from "@/components/GuestSignOut";
import { Heading, PageShell } from "@/components/ui";
import { getMembershipByInviteCode } from "@/lib/authz";
import { db } from "@/lib/db";
import { daysLeft, kashida } from "@/lib/format";
import { isAlbumExpired } from "@/lib/wedding-logic";
import { bride as bt } from "@/lib/strings/bride";
import { requireUser } from "@/lib/session";
import { sg } from "@/lib/strings/setup-guest";
import { AlbumGrid } from "./AlbumGrid";

export default async function AlbumPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const user = await requireUser(`/i/${code}/album`);
  const m = await getMembershipByInviteCode(code, user.id);
  if (!m) redirect(`/i/${code}`);
  const w = m.wedding;
  const isBride = w.brideId === user.id;
  const expired = isAlbumExpired(w.albumExpiresAt);

  // Mirrors canViewPhotoRule: bride sees all; a guest only APPROVED photos shared with her group, until expiry.
  const photos =
    expired && !isBride
      ? []
      : await db.photo.findMany({
          where: isBride
            ? { weddingId: w.id, status: { in: ["PENDING", "APPROVED"] } }
            : { weddingId: w.id, status: "APPROVED", shares: { some: { groupId: m.groupId } } },
          orderBy: { createdAt: "desc" },
          select: { id: true, category: true },
        });

  return (
    <PageShell className="gap-5">
      <div className="flex min-h-11 items-center justify-between">
        <Link href={`/i/${code}/upload`} className="flex min-h-11 items-center gap-1.5 text-sm text-plum">
          <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M9 6l6 6-6 6" />
          </svg>
          {sg.album.back}
        </Link>
        <span className="text-[13px] text-muted">{sg.album.sharedWith(m.group.name)}</span>
      </div>
      <div className="flex flex-col gap-1.5">
        <Heading className="text-[34px]">{sg.album.title(kashida(w.brideName))}</Heading>
        {!expired && <p className="text-sm text-muted-strong">{sg.album.count(photos.length)}</p>}
      </div>
      {expired && !isBride ? (
        <div role="status" data-testid="album-expired" className="flex flex-col gap-2 rounded-2xl bg-plum-soft p-5 text-center">
          <p className="text-lg font-bold">{bt.expired.title}</p>
          <p className="text-sm leading-[1.8]">{bt.expired.body(w.brideName)}</p>
          <p className="text-[13px] leading-[1.7] text-muted-strong">{bt.expired.hint}</p>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2.5 rounded-xl bg-plum-soft px-3.5 py-3">
            <svg aria-hidden className="flex-none" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5B2A55" strokeWidth="1.6">
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <p className="text-[13px] leading-[1.6]">{sg.album.viewOnly(daysLeft(w.albumExpiresAt))}</p>
          </div>
          <AlbumGrid photos={photos} />
        </>
      )}
      <div className="flex-1" />
      <Link href="/" className="flex min-h-11 items-center justify-center text-center text-[13px] text-plum underline">
        {sg.album.footer}
      </Link>
      <FeedbackLink from={`/i/${code}/album`} />
      <GuestSignOut />
    </PageShell>
  );
}
