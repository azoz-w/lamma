import { redirect } from "next/navigation";
import { Heading, LinkButton, PageShell } from "@/components/ui";
import { getWeddingForBride } from "@/lib/authz";
import { db } from "@/lib/db";
import { getOrigin } from "@/lib/origin";
import { requireUser } from "@/lib/session";
import { sg } from "@/lib/strings/setup-guest";
import { inviteUrl, waLink } from "@/lib/wa";
import { StepHeader } from "../StepHeader";
import { AddGroup } from "./AddGroup";
import { GroupCard } from "./GroupCard";

export default async function GroupsPage({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const { w } = await searchParams;
  const user = await requireUser(`/new/groups?w=${w ?? ""}`);
  const wedding = w ? await getWeddingForBride(w, user.id) : null;
  if (!wedding) redirect("/new");
  const origin = await getOrigin();
  const groups = await db.group.findMany({
    where: { weddingId: wedding.id },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { memberships: { where: { role: "GUEST" } } } } },
  });
  return (
    <PageShell>
      <StepHeader step={3} backHref={`/new/design?w=${wedding.slug}`} />
      <div className="flex flex-col gap-2">
        <Heading>{sg.groups.title}</Heading>
        <p className="text-sm leading-[1.7] text-muted-strong">{sg.groups.intro}</p>
      </div>
      <div className="flex flex-col gap-3">
        {groups.map((g) => {
          const url = inviteUrl(origin, g.inviteCode);
          return (
            <GroupCard
              key={g.id}
              name={g.name}
              joined={g._count.memberships}
              url={url}
              waHref={waLink(sg.groups.waMessage(wedding.brideName, url))}
            />
          );
        })}
        <AddGroup slug={wedding.slug} />
      </div>
      <div className="flex flex-col gap-1 rounded-xl bg-plum-soft px-3.5 py-3">
        <p className="text-[13px] font-bold">{sg.groups.screenshotTitle}</p>
        <p className="text-[13px] leading-relaxed text-muted-strong">{sg.groups.screenshotNote}</p>
      </div>
      <div className="flex-1" />
      <LinkButton href={`/w/${wedding.slug}`} className="min-h-[54px] text-[17px] font-bold">
        {sg.groups.finish}
      </LinkButton>
    </PageShell>
  );
}
