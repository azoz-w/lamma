import { supportWhatsappUrl } from "@/lib/site";
import { launch } from "@/lib/strings/launch";

/** Small "contact us" wa.me link; renders nothing when SUPPORT_WHATSAPP is unset. */
export function SupportLink({ className = "" }: { className?: string }) {
  const href = supportWhatsappUrl(launch.support.whatsappText);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex min-h-11 items-center justify-center text-xs text-plum underline ${className}`}
    >
      {launch.support.link}
    </a>
  );
}
