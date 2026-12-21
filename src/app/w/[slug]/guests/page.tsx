import Link from "next/link";
import { BrideNav } from "@/components/BrideNav";
import { Heading, PageShell } from "@/components/ui";
import { requireBride } from "@/lib/bride";
import { db } from "@/lib/db";
import { filterGuestsByGroup } from "@/lib/guest-logic";
import { maskPhone } from "@/lib/phone";
import { guests as t } from "@/lib/strings/guests";
import { GuestRow } from "./GuestRow";

export default async function GuestsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ g?: string }>;
}) {
  const { slug } = await params;
  const { g } = await searchParams;
  const { wedding } = await requireBride(slug, `/w/${slug}/guests`);

  const [groups, memberships, uploadCounts] = await Promise.all([
    db.group.findMany({ where: { weddingId: wedding.id }, orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    // GUEST only: the bride's own membership is never listed.
    db.membership.findMany({
      where: { weddingId: wedding.id, role: "GUEST" },
      include: { user: { select: { name: true, phone: true } } },
      orderBy: { id: "asc" },
    }),
    db.photo.groupBy({ by: ["uploaderId"], where: { weddingId: wedding.id }, _count: { _all: true } }),
  ]);
  const uploads = new Map(uploadCounts.map((c) => [c.uploaderId, c._count._all]));
  const rows = filterGuestsByGroup(memberships, g, groups.map((x) => x.id));
  const active = rows === memberships ? "" : g;

  const chip = (on: boolean) =>
    `flex min-h-11 items-center rounded-full border px-4 text-sm ${
      on ? "border-plum bg-plum font-semibold text-white" : "border-line bg-white text-ink"
    }`;

  return (
    <PageShell className="gap-4 px-6">
      <div className="flex min-h-11 items-center">
        <Link href={`/w/${slug}`} className="text-sm text-plum">
          {t.back}
        </Link>
      </div>
      <div className="flex flex-col gap-2">
        <Heading>{t.title}</Heading>
        <p className="text-sm leading-[1.7] text-muted-strong">{t.intro}</p>
      </div>
      <nav aria-label={t.filterLabel} className="flex flex-wrap gap-2">
        <Link href={`/w/${slug}/guests`} aria-current={!active ? "true" : undefined} className={chip(!active)}>
          {t.all}
        </Link>
        {groups.map((x) => (
          <Link
            key={x.id}
            href={`/w/${slug}/guests?g=${x.id}`}
            aria-current={active === x.id ? "true" : undefined}
            className={chip(active === x.id)}
          >
            {x.name}
          </Link>
        ))}
      </nav>
      <div className="flex flex-col gap-3">
        {rows.length === 0 && <p className="text-sm text-muted">{t.empty}</p>}
        {rows.map((m) => (
          <GuestRow
            key={m.id}
            slug={slug}
            membershipId={m.id}
            name={m.user.name ?? t.noName}
            phone={maskPhone(m.user.phone)}
            groupId={m.groupId}
            rsvp={m.rsvp}
            uploads={uploads.get(m.userId) ?? 0}
            groups={groups}
          />
        ))}
      </div>
      <div className="flex-1" />
      <BrideNav slug={slug} active="invite" from={`/w/${slug}/guests`} />
    </PageShell>
  );
}