import Link from "next/link";
import { feedback } from "@/lib/strings/guests";

/** Small "your feedback matters" link; `from` is the path of the page it is shown on. */
export function FeedbackLink({ from }: { from: string }) {
  return (
    <Link
      href={`/feedback?from=${encodeURIComponent(from)}`}
      className="flex min-h-11 items-center justify-center text-center text-[13px] text-muted-strong underline"
    >
      {feedback.link}
    </Link>
  );
}