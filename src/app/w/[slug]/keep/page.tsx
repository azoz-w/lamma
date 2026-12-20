import Link from "next/link";
import { headers } from "next/headers";
import { PageShell, Heading } from "@/components/ui";
import { db } from "@/lib/db";
import { requireBride } from "@/lib/bride";
import { arDigits, isExpired, formatBytesAr, formatDayMonthAr, waThanksLink } from "@/lib/bride-logic";
import { bride as t } from "@/lib/strings/bride";
import { SignOutMenu } from "@/components/SignOutMenu";
import { EndAlbum } from "./EndAlbum";
import { DownloadAll } from "./DownloadAll";

export default async function KeepPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { wedding } = await requireBride(slug, `/w/${slug}/keep`);
  const notRejected = { weddingId: wedding.id, status: { in: ["PENDING" as const, "APPROVED" as const] } };
  const [received, uploaders, shared, size] = await Promise.all([
    db.photo.count({ where: notRejected }),
    db.photo.groupBy({ by: ["uploaderId"], where: notRejected }),
    db.photo.count({ where: { ...notRejected, shares: { some: {} } } }),
    db.photo.aggregate({ where: { weddingId: wedding.id, status: "APPROVED" }, _sum: { bytes: true } }),
  ]);
  const ended = isExpired(wedding.albumExpiresAt);

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const wa = waThanksLink(t.keep.thanksMessage, `${proto}://${host}/`);

  const stats = [
    { n: received, label: t.keep.received },
    { n: uploaders.length, label: t.keep.uploaders },
    { n: shared, label: t.keep.shared },
  ];

  return (
    <PageShell className="gap-4 px-6">
      <div className="flex min-h-11 items-center">
        <Link href={`/w/${slug}`} className="text-sm text-plum">
          {t.keep.home}
        </Link>
      </div>
      <div className="flex flex-col gap-1.5">
        <Heading className="text-[34px] leading-[1.25]">{t.keep.title}</Heading>
        <p className="text-sm text-muted-strong">{t.keep.congrats(wedding.brideName)}</p>
      </div>

      <p
        role="note"
        data-testid="download-before"
        className="rounded-xl border border-gold bg-[#FBF3E4] px-3.5 py-3 text-[13px] leading-relaxed text-ink"
      >
        {ended ? t.keep.downloadBeforeEnded : t.keep.downloadBefore(formatDayMonthAr(wedding.albumExpiresAt))}
      </p>

      <div className="grid grid-cols-3 gap-2">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col gap-0.5 rounded-[14px] border border-line bg-white p-3">
            <span className="text-[22px] font-bold">{arDigits(s.n)}</span>
            <span className="text-xs text-muted">{s.label}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-2.5 rounded-2xl bg-plum px-5 py-[18px] text-white">
        <span className="text-base font-bold">{t.keep.downloadTitle}</span>
        <span className="text-[13px] leading-relaxed text-[#E8DDE6]">{t.keep.downloadBody}</span>
        <DownloadAll slug={slug} label={t.keep.download(formatBytesAr(size._sum.bytes ?? 0))} />
      </div>

      <div className="flex flex-col gap-2 rounded-[14px] border border-line bg-white px-4 py-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[15px] font-bold">{t.keep.album}</span>
          <span className="text-xs text-muted">
            {ended ? t.keep.ended : t.keep.expiresOn(formatDayMonthAr(wedding.albumExpiresAt))}
          </span>
        </div>
        <p className="text-[13px] leading-relaxed text-muted-strong">{t.keep.albumBody}</p>
        <EndAlbum slug={slug} ended={ended} />
      </div>

      <div className="flex flex-col gap-2 rounded-[14px] bg-plum-soft px-4 py-3.5">
        <span className="text-[15px] font-bold">{t.keep.thanksTitle}</span>
        <span className="text-[13px] leading-relaxed text-muted-strong">{t.keep.thanksBody}</span>
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-11 items-center self-start rounded-[10px] border-[1.5px] border-plum bg-white px-4 text-sm font-bold text-plum"
        >
          {t.keep.thanksButton}
        </a>
      </div>
      <Link href={`/w/${slug}/delete`} className="flex min-h-11 items-center text-sm text-danger">
        {t.keep.deleteLink}
      </Link>
      <SignOutMenu />
    </PageShell>
  );
}
