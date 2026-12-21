import Link from "next/link";
import { Heading, LinkButton, PageShell } from "@/components/ui";
import { FeedbackLink } from "@/components/FeedbackLink";
import { SignOutMenu } from "@/components/SignOutMenu";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { me as t } from "@/lib/strings/guests";

export const metadata = { robots: { index: false, follow: false } };

export default async function MePage() {
  const user = await requireUser("/me");
  const [weddings, invitations] = await Promise.all([
    db.wedding.findMany({ where: { brideId: user.id }, orderBy: { createdAt: "desc" } }),
    db.membership.findMany({
      where: { userId: user.id, role: "GUEST" },
      include: { group: true, wedding: true },
      orderBy: { wedding: { date: "desc" } },
    }),
  ]);
  const row = "flex min-h-14 flex-col justify-center gap-0.5 no-underline";
  return (
    <PageShell className="gap-5 px-6">
      <Heading>{t.title}</Heading>
      {weddings.length === 0 && invitations.length === 0 && (
        <p className="text-sm leading-[1.7] text-muted-strong">{t.none}</p>
      )}
      {weddings.length > 0 && (
        <section className="flex flex-col gap-2" aria-label={t.weddings}>
          <h2 className="text-[15px] font-semibold">{t.weddings}</h2>
          {weddings.map((w) => (
            <div key={w.id} className="rounded-2xl border border-line bg-white">
              <Link href={`/w/${w.slug}`} className={`${row} px-4`} data-testid="me-wedding">
                <span className="text-base font-bold">{t.weddingOf(w.brideName)}</span>
                <span className="text-[13px] text-muted">{formatDate(w.date)}</span>
              </Link>
            </div>
          ))}
        </section>
      )}
      {invitations.length > 0 && (
        <section className="flex flex-col gap-2" aria-label={t.invitations}>
          <h2 className="text-[15px] font-semibold">{t.invitations}</h2>
          {invitations.map((m) => (
            <div key={m.id} className="rounded-2xl border border-line bg-white">
              <Link href={`/i/${m.group.inviteCode}`} className={`${row} px-4`} data-testid="me-invitation">
                <span className="text-base font-bold">{t.weddingOf(m.wedding.brideName)}</span>
                <span className="text-[13px] text-muted">{t.group(m.group.name)}</span>
              </Link>
            </div>
          ))}
        </section>
      )}
      <LinkButton href="/new" variant="secondary">
        {t.newWedding}
      </LinkButton>
      <div className="flex-1" />
      <SignOutMenu />
      <FeedbackLink from="/me" />
    </PageShell>
  );
}