import { Heading, LinkButton, PageShell } from "@/components/ui";
import { launch } from "@/lib/strings/launch";

export default function NotFound() {
  const t = launch.notFound;
  return (
    <PageShell className="justify-center">
      <div className="flex flex-col gap-3 text-center">
        <p aria-hidden className="text-[64px] font-bold leading-none text-gold">٤٠٤</p>
        <Heading className="text-[32px]">{t.title}</Heading>
        <p className="text-[15px] leading-[1.8] text-muted-strong">{t.body}</p>
      </div>
      <LinkButton href="/">{t.home}</LinkButton>
    </PageShell>
  );
}
