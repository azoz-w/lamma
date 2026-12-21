import { Heading, PageShell } from "@/components/ui";
import { feedbackPath } from "@/lib/feedback-logic";
import { feedback as t } from "@/lib/strings/guests";
import { FeedbackForm } from "./FeedbackForm";

export const metadata = { robots: { index: false, follow: false } };

export default async function FeedbackPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const { from } = await searchParams;
  return (
    <PageShell>
      <div className="flex flex-col gap-2">
        <Heading>{t.title}</Heading>
        <p className="text-[15px] leading-[1.7] text-muted-strong">{t.intro}</p>
      </div>
      <FeedbackForm from={feedbackPath(from)} />
    </PageShell>
  );
}