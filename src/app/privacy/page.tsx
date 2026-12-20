import Link from "next/link";
import { Heading, PageShell } from "@/components/ui";
import { SupportLink } from "@/components/SupportLink";
import { supportEmail } from "@/lib/site";
import { ar } from "@/lib/strings/ar";

// NOTE: This policy text is a draft and MUST be reviewed by someone who knows Saudi PDPL
// (Personal Data Protection Law) before launch. Bump CONSENT_VERSION in src/lib/consent.ts when
// the text changes materially. The contact placeholder is replaced by SUPPORT_EMAIL (line hidden if unset).
export default function PrivacyPage() {
  const t = ar.privacy;
  const email = supportEmail();
  const placeholder = "[البريد الإلكتروني للتواصل]";
  return (
    <PageShell>
      <Link href="/" className="flex min-h-11 items-center text-sm text-plum">
        {t.back}
      </Link>
      <div className="flex flex-col gap-2">
        <Heading>{t.title}</Heading>
        <p className="text-xs text-muted">{t.updated}</p>
      </div>
      {t.sections.map((s) => (
        <section key={s.h} className="flex flex-col gap-2">
          <h2 className="text-[17px] font-bold">{s.h}</h2>
          <ul className="flex list-disc flex-col gap-1.5 ps-5 text-sm leading-[1.8] text-muted-strong">
            {s.p
              .filter((x) => email || !x.includes(placeholder))
              .map((x) => (
                <li key={x}>{email ? x.replace(placeholder, email) : x}</li>
              ))}
          </ul>
        </section>
      ))}
      <SupportLink />
    </PageShell>
  );
}
