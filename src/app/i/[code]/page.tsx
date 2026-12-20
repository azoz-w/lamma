import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LinkButton } from "@/components/ui";
import { db } from "@/lib/db";
import { formatDate, formatTime, kashida } from "@/lib/format";
import { getSession } from "@/lib/session";
import { SupportLink } from "@/components/SupportLink";
import { ar } from "@/lib/strings/ar";
import { launch } from "@/lib/strings/launch";
import { sg } from "@/lib/strings/setup-guest";
import { COLOR_HEX, FACE, PAPER } from "@/lib/theme";
import { rsvpAction } from "./actions";

// Generic on purpose: link previews (WhatsApp) must not reveal names, dates or whether a code exists.
export function generateMetadata(): Metadata {
  const t = launch.invitePreview;
  return {
    title: t.title,
    description: t.description,
    robots: { index: false, follow: false },
    openGraph: {
      title: t.title,
      description: t.description,
      siteName: ar.app.name,
      type: "website",
      locale: "ar_SA",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: t.imageAlt }],
    },
    twitter: { card: "summary_large_image", title: t.title, description: t.description, images: ["/og.png"] },
  };
}

export default async function InvitePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const group = await db.group.findUnique({ where: { inviteCode: code }, include: { wedding: true } });
  if (!group) notFound();
  const w = group.wedding;

  const session = await getSession();
  let membership = null;
  if (session) {
    const user = await db.user.findUnique({ where: { id: session.userId } });
    if (user) {
      membership = await db.membership.findUnique({
        where: { weddingId_userId: { weddingId: w.id, userId: user.id } },
      });
      if (!membership) {
        // Joining is idempotent: a concurrent request may win the unique constraint.
        membership = await db.membership
          .create({ data: { weddingId: w.id, userId: user.id, groupId: group.id, role: "GUEST" } })
          .catch(() =>
            db.membership.findUnique({ where: { weddingId_userId: { weddingId: w.id, userId: user.id } } }),
          );
      }
    }
  }

  const ink = COLOR_HEX[w.color];
  const time = formatTime(w.time);
  const loginHref = `/login?next=${encodeURIComponent(`/i/${code}`)}`;
  const rows: [string, string][] = [
    [sg.invite.day, formatDate(w.date)],
    ...(time ? ([[sg.invite.time, time]] as [string, string][]) : []),
    ...(w.venue || w.city ? ([[sg.invite.place, [w.venue, w.city].filter(Boolean).join("، ")]] as [string, string][]) : []),
  ];
  const btn = "inline-flex min-h-12 flex-1 items-center justify-center rounded-xl border-[1.5px] text-[15px] font-semibold";

  return (
    <div dir="rtl" className="min-h-dvh" style={{ background: PAPER[w.style] }}>
      <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col gap-5 px-7 pb-6 pt-10">
        <div className="flex flex-col items-center gap-2 pt-2 text-center">
          <svg aria-hidden width="56" height="28" viewBox="0 0 56 28" fill="none" stroke="#A8844F" strokeWidth="1.4">
            <path d="M2 14h18M36 14h18" />
            <path d="M28 4c4 4 4 16 0 20c-4-4-4-16 0-20z" />
          </svg>
          <p className="text-sm text-muted">{sg.invite.invitedTo}</p>
          <h1 className="text-[64px] font-bold leading-[1.1]" style={{ fontFamily: FACE[w.style], color: ink }}>
            {kashida(w.brideName)}
          </h1>
          <p className="text-[15px] leading-[1.7] text-muted-strong">{sg.invite.welcome}</p>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-white px-5 py-[18px]">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 text-sm">
              <span className="text-muted">{k}</span>
              <span className="font-semibold">{v}</span>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2.5">
          <p className="text-sm font-semibold">{sg.invite.willAttend}</p>
          {membership ? (
            <>
              <div className="flex gap-2.5">
                <form action={rsvpAction.bind(null, code, "YES")} className="flex flex-1">
                  <button
                    type="submit"
                    aria-pressed={membership.rsvp === "YES"}
                    className={`${btn} ${membership.rsvp === "YES" ? "border-transparent text-white" : "bg-white"}`}
                    style={membership.rsvp === "YES" ? { background: ink } : { borderColor: ink, color: ink }}
                  >
                    {sg.invite.yes}
                  </button>
                </form>
                <form action={rsvpAction.bind(null, code, "NO")} className="flex flex-1">
                  <button
                    type="submit"
                    aria-pressed={membership.rsvp === "NO"}
                    className={`${btn} ${membership.rsvp === "NO" ? "border-ink bg-plum-soft" : "border-input-line bg-white"}`}
                  >
                    {sg.invite.no}
                  </button>
                </form>
              </div>
              {membership.rsvp !== "PENDING" && (
                <p className="text-sm text-success">
                  {membership.rsvp === "YES" ? sg.invite.answeredYes : sg.invite.answeredNo}
                </p>
              )}
            </>
          ) : (
            <div className="flex gap-2.5">
              <Link href={loginHref} className={`${btn} text-white`} style={{ background: ink, borderColor: ink }}>
                {sg.invite.yes}
              </Link>
              <Link href={loginHref} className={`${btn} border-input-line bg-white`}>
                {sg.invite.no}
              </Link>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 rounded-2xl bg-plum-soft px-5 py-[18px]">
          <div className="flex items-center gap-2.5">
            <svg aria-hidden className="flex-none" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth="1.6">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            <p className="text-sm leading-[1.7]">{sg.invite.privacy}</p>
          </div>
          <LinkButton href={membership ? `/i/${code}/upload` : loginHref}>{sg.invite.upload}</LinkButton>
          {membership && (
            <LinkButton href={`/i/${code}/album`} variant="secondary">
              {sg.invite.album}
            </LinkButton>
          )}
        </div>

        <div className="flex-1" />
        <p className="text-center text-xs text-muted">
          {sg.invite.footer} <Link href="/" className="text-plum underline">{ar.app.name}</Link>
        </p>
        <SupportLink className="-mt-3" />
      </main>
    </div>
  );
}
