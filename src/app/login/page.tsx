import Link from "next/link";
import { Heading, PageShell } from "@/components/ui";
import { ar } from "@/lib/strings/ar";
import { LoginForm } from "./LoginForm";
import { primaryChannel, smsAvailable } from "@/lib/otp";
import { safeNext } from "@/lib/safe-next";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <PageShell>
      <Link href="/" className="flex min-h-11 items-center gap-1.5 text-sm text-plum">
        <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M9 6l6 6-6 6" />
        </svg>
        {ar.login.back}
      </Link>
      <div className="flex flex-col gap-2">
        <Heading>{ar.login.title}</Heading>
        <p className="text-[15px] leading-[1.7] text-muted-strong">{ar.login.intro}</p>
      </div>
      <LoginForm next={safeNext(next)} smsAvailable={smsAvailable()} primary={primaryChannel()} />
      <div className="flex-1" />
      <p className="text-center text-xs leading-[1.7] text-muted">{ar.login.footer}</p>
    </PageShell>
  );
}
