"use client";

import { Button, Heading, LinkButton, PageShell } from "@/components/ui";
import { launch } from "@/lib/strings/launch";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = launch.error;
  return (
    <PageShell className="justify-center">
      <div className="flex flex-col gap-3 text-center">
        <Heading className="text-[32px]">{t.title}</Heading>
        <p className="text-[15px] leading-[1.8] text-muted-strong">{t.body}</p>
      </div>
      <div className="flex flex-col gap-2.5">
        <Button onClick={() => reset()}>{t.retry}</Button>
        <LinkButton href="/" variant="secondary">{t.home}</LinkButton>
      </div>
    </PageShell>
  );
}
