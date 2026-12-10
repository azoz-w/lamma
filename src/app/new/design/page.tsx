import { redirect } from "next/navigation";
import { Heading, PageShell } from "@/components/ui";
import { getWeddingForBride } from "@/lib/authz";
import { formatDate, formatTime } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { sg } from "@/lib/strings/setup-guest";
import { StepHeader } from "../StepHeader";
import { DesignForm } from "./DesignForm";

export default async function DesignPage({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const { w } = await searchParams;
  const user = await requireUser(`/new/design?w=${w ?? ""}`);
  const wedding = w ? await getWeddingForBride(w, user.id) : null;
  if (!wedding) redirect("/new");
  const time = formatTime(wedding.time);
  return (
    <PageShell>
      <StepHeader step={2} backHref={`/new?w=${wedding.slug}`} />
      <Heading>{sg.design.title}</Heading>
      <DesignForm
        slug={wedding.slug}
        brideName={wedding.brideName}
        dateText={formatDate(wedding.date) + (time ? ` · ${time}` : "")}
        initialStyle={wedding.style}
        initialColor={wedding.color}
      />
    </PageShell>
  );
}
