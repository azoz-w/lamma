import { Heading, PageShell } from "@/components/ui";
import { getWeddingForBride } from "@/lib/authz";
import { requireUser } from "@/lib/session";
import { sg } from "@/lib/strings/setup-guest";
import { DetailsForm } from "./DetailsForm";
import { StepHeader } from "./StepHeader";

export default async function NewWeddingPage({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const { w } = await searchParams;
  const user = await requireUser(w ? `/new?w=${w}` : "/new");
  const wedding = w ? await getWeddingForBride(w, user.id) : null;
  return (
    <PageShell>
      <StepHeader step={1} backHref="/" />
      <Heading>{sg.create.title}</Heading>
      <DetailsForm
        initial={{
          slug: wedding?.slug,
          brideName: wedding?.brideName ?? user.name ?? "",
          date: wedding?.date.toISOString().slice(0, 10) ?? "",
          time: wedding?.time ?? "",
          venue: wedding?.venue ?? "",
        }}
      />
    </PageShell>
  );
}
