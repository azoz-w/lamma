import Link from "next/link";
import { redirect } from "next/navigation";
import { FeedbackLink } from "@/components/FeedbackLink";
import { GuestSignOut } from "@/components/GuestSignOut";
import { Heading, LinkButton, PageShell } from "@/components/ui";
import { getMembershipByInviteCode } from "@/lib/authz";
import { hasCurrentConsent } from "@/lib/consent";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { sg } from "@/lib/strings/setup-guest";
import { ConsentGate } from "./ConsentGate";
import { MyPending } from "./MyPending";
import { UploadForm } from "./UploadForm";

export default async function UploadPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const user = await requireUser(`/i/${code}/upload`);
  const m = await getMembershipByInviteCode(code, user.id);
  if (!m) redirect(`/i/${code}`);
  const consented = hasCurrentConsent(user);
  const mine = consented
    ? await db.photo.findMany({
        where: { weddingId: m.weddingId, uploaderId: user.id, status: "PENDING" },
        orderBy: { createdAt: "asc" },
        select: { id: true, category: true },
      })
    : [];
  return (
    <PageShell>
      <div className="flex min-h-11 items-center justify-between">
        <Link href={`/i/${code}`} className="flex min-h-11 items-center gap-1.5 text-sm text-plum">
          <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M9 6l6 6-6 6" />
          </svg>
          {sg.upload.back}
        </Link>
        <span className="text-[13px] text-muted">{sg.upload.weddingOf(m.wedding.brideName)}</span>
      </div>
      <div className="flex flex-col gap-2">
        <Heading>{sg.upload.title}</Heading>
        <p className="text-sm leading-[1.7] text-muted-strong">{sg.upload.intro}</p>
      </div>
      {consented ? (
        <>
          <UploadForm code={code} />
          <MyPending code={code} photos={mine} />
        </>
      ) : (
        <ConsentGate code={code} />
      )}
      <div className="flex-1" />
      <LinkButton href={`/i/${code}/album`} variant="secondary">
        {sg.upload.album}
      </LinkButton>
      <FeedbackLink from={`/i/${code}/upload`} />
      <GuestSignOut />
    </PageShell>
  );
}
