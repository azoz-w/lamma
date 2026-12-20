import Link from "next/link";
import { Heading, PageShell } from "@/components/ui";
import { requireBride } from "@/lib/bride";
import { formatBytesAr } from "@/lib/bride-logic";
import { bride as t } from "@/lib/strings/bride";
import { summarizeWeddingDeletion } from "@/lib/wedding-delete";
import { DeleteForm } from "./DeleteForm";

export default async function DeletePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { wedding } = await requireBride(slug, `/w/${slug}/delete`);
  const s = await summarizeWeddingDeletion(wedding.id);
  const items = [
    t.del.items.photos(s.photos),
    t.del.items.size(formatBytesAr(s.bytes)),
    t.del.items.groups(s.groups),
    t.del.items.members(s.members),
    t.del.items.views(s.views),
  ];
  return (
    <PageShell className="gap-4 px-6">
      <div className="flex min-h-11 items-center">
        <Link href={`/w/${slug}/keep`} className="text-sm text-plum">
          {t.del.cancel}
        </Link>
      </div>
      <Heading>{t.del.title}</Heading>
      <p className="text-sm leading-[1.7] text-danger">{t.del.warn}</p>
      <ul className="flex flex-col gap-1.5 rounded-xl border border-line bg-white px-4 py-3 text-sm" data-testid="delete-summary">
        {items.map((i) => (
          <li key={i}>• {i}</li>
        ))}
      </ul>
      <p className="rounded-xl bg-plum-soft px-3.5 py-3 text-[13px] leading-relaxed">
        {t.del.downloadFirst}{" "}
        <Link href={`/w/${slug}/keep`} className="font-semibold text-plum">
          {t.del.downloadLink}
        </Link>
      </p>
      <DeleteForm slug={slug} brideName={wedding.brideName} />
    </PageShell>
  );
}
