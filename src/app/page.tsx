import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { homeDestination } from "@/lib/home-logic";
import { getSession } from "@/lib/session";
import { Heading, LinkButton, PageShell } from "@/components/ui";
import { SupportLink } from "@/components/SupportLink";
import { ar } from "@/lib/strings/ar";
import { sg } from "@/lib/strings/setup-guest";

export default async function Home() {
  const session = await getSession();
  if (session) {
    const [brides, guestCount] = await Promise.all([
      db.wedding.findMany({ where: { brideId: session.userId }, select: { slug: true }, take: 2 }),
      db.membership.count({ where: { userId: session.userId, role: "GUEST" } }),
    ]);
    redirect(homeDestination(brides.map((w) => w.slug), guestCount));
  }
  const l = sg.landing;
  return (
    <PageShell className="gap-5">
      <div className="flex min-h-11 items-center justify-between">
        <span className="text-base font-bold text-plum">{ar.app.name}</span>
        <Link href="/login" className="flex min-h-11 items-center text-sm text-plum">
          {l.login}
        </Link>
      </div>
      <div className="flex flex-col gap-2.5 pt-2">
        <Heading className="text-[38px] leading-[1.3]">{l.title}</Heading>
        <p className="text-[15px] leading-[1.7] text-muted-strong">{l.intro}</p>
      </div>
      <ol className="flex flex-col gap-3">
        {l.steps.map(([title, sub], i) => (
          <li key={title} className="flex items-start gap-3">
            <span className="flex size-8 flex-none items-center justify-center rounded-full bg-plum-soft font-bold text-plum">
              {l.digits[i]}
            </span>
            <div>
              <p className="text-[15px] font-bold">{title}</p>
              <p className="text-[13px] text-muted">{sub}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="flex-1" />
      <div className="flex flex-col gap-2.5">
        <LinkButton href="/new" className="min-h-[54px] text-[17px] font-bold">
          {l.cta}
        </LinkButton>
        <p className="text-center text-xs text-muted">{l.note}</p>
        <div className="flex items-center justify-center gap-4 text-xs">
          <Link href="/privacy" className="flex min-h-11 items-center text-muted underline">{ar.privacy.title}</Link>
          <SupportLink />
        </div>
      </div>
    </PageShell>
  );
}
