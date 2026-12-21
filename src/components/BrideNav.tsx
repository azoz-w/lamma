import Link from "next/link";
import { FeedbackLink } from "@/components/FeedbackLink";
import { bride } from "@/lib/strings/bride";

export function BrideNav({
  slug,
  active,
  from,
}: {
  slug: string;
  active: "home" | "photos" | "share" | "invite";
  /** Path the feedback link reports; defaults to the active tab's page. */
  from?: string;
}) {
  const items = [
    { key: "home", label: bride.nav.home, href: `/w/${slug}` },
    { key: "photos", label: bride.nav.photos, href: `/w/${slug}/review` },
    { key: "share", label: bride.nav.share, href: `/w/${slug}/share` },
    { key: "invite", label: bride.nav.invite, href: `/w/${slug}/groups` },
  ] as const;
  const here = from ?? items.find((i) => i.key === active)!.href;
  return (
    <div className="flex flex-col">
    <nav aria-label={bride.nav.menu} className="grid grid-cols-4 border-t border-line pt-2.5">
      {items.map((i) => (
        <Link
          key={i.key}
          href={i.href}
          aria-current={i.key === active ? "page" : undefined}
          className={`flex min-h-11 items-center justify-center text-[13px] ${
            i.key === active ? "font-semibold text-ink" : "text-muted"
          }`}
        >
          {i.label}
        </Link>
      ))}
    </nav>
    <FeedbackLink from={here} />
    </div>
  );
}
