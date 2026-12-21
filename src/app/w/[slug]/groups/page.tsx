import Link from "next/link";
import { Heading, PageShell } from "@/components/ui";
import { BrideNav } from "@/components/BrideNav";
import { db } from "@/lib/db";
import { requireBride } from "@/lib/bride";
import { getOrigin } from "@/lib/origin";
import { bride as t } from "@/lib/strings/bride";
import { guests as gs } from "@/lib/strings/guests";
import { inviteUrl, waLink } from "@/lib/wa";
import { AddGroup } from "./AddGroup";
import { GroupRow } from "./GroupRow";

export default async function GroupsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { wedding } = await requireBride(slug, `/w/${slug}/groups`);
  const origin = process.env.NEXT_PUBLIC_APP_URL || (await getOrigin());
  const groups = await db.group.findMany({
    where: { weddingId: wedding.id },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { memberships: { where: { role: "GUEST" } } } } },
  });
  return (
    <PageShell className="gap-4 px-6">
      <div className="flex min-h-11 items-center">
        <Link href={`/w/${slug}`} className="text-sm text-plum">
          {t.groupsPage.back}
        </Link>
      </div>
      <div className="flex flex-col gap-2">
        <Heading>{t.groupsPage.title}</Heading>
        <p className="text-sm leading-[1.7] text-muted-strong">{t.groupsPage.intro}</p>
      </div>
      <div className="flex flex-col gap-3">
        {groups.map((g, i) => {
          const url = inviteUrl(origin, g.inviteCode);
          return (
            <GroupRow
              key={g.id}
              slug={slug}
              id={g.id}
              name={g.name}
              joined={g._count.memberships}
              url={url}
              waHref={waLink(t.groupsPage.inviteMessage(wedding.brideName, url))}
              first={i === 0}
              last={i === groups.length - 1}
            />
          );
        })}
        <AddGroup slug={slug} />
      </div>
      <Link href={`/w/${slug}/guests`} className="flex min-h-11 items-center text-sm text-plum">
        {gs.seeGuests}
      </Link>
      <div className="flex-1" />
      <BrideNav slug={slug} active="invite" />
    </PageShell>
  );
}
