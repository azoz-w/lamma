import { notFound } from "next/navigation";
import { getWeddingForBride } from "@/lib/authz";
import { requireUser } from "@/lib/session";

/** Page/action guard: signed in (else /login?next) and the wedding's bride (else 404). */
export async function requireBride(slug: string, nextPath: string) {
  const user = await requireUser(nextPath);
  const wedding = await getWeddingForBride(slug, user.id);
  if (!wedding) notFound();
  return { user, wedding };
}
