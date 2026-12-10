import { Heading, LinkButton, PageShell } from "@/components/ui";
import { ar } from "@/lib/strings/ar";

export default function Home() {
  return (
    <PageShell className="justify-center">
      <Heading>{ar.app.name}</Heading>
      <p className="text-muted-strong">{ar.app.tagline}</p>
      <LinkButton href="/login">{ar.landing.cta}</LinkButton>
    </PageShell>
  );
}
