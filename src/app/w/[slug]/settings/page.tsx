import Link from "next/link";
import { Heading, PageShell } from "@/components/ui";
import { requireBride } from "@/lib/bride";
import { formatDayMonthAr } from "@/lib/bride-logic";
import { bride as t } from "@/lib/strings/bride";
import { SettingsForm } from "./SettingsForm";

export default async function SettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { wedding: w } = await requireBride(slug, `/w/${slug}/settings`);
  return (
    <PageShell className="gap-4 px-6">
      <div className="flex min-h-11 items-center">
        <Link href={`/w/${slug}`} className="text-sm text-plum">
          {t.keep.home}
        </Link>
      </div>
      <Heading>{t.settings.title}</Heading>
      <SettingsForm
        initial={{
          slug,
          brideName: w.brideName,
          date: w.date.toISOString().slice(0, 10),
          time: w.time ?? "",
          venue: w.venue ?? "",
          city: w.city ?? "",
          style: w.style,
          color: w.color,
        }}
        dateNote={t.settings.dateNote(formatDayMonthAr(w.albumExpiresAt))}
      />
      <Link href={`/w/${slug}/delete`} className="flex min-h-11 items-center text-sm text-danger">
        {t.settings.dangerLink}
      </Link>
    </PageShell>
  );
}
