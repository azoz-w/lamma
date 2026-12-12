import { db } from "@/lib/db";
import { getMembershipByInviteCode } from "@/lib/authz";
import { hasCurrentConsent } from "@/lib/consent";
import { getSession } from "@/lib/session";
import { sg } from "@/lib/strings/setup-guest";

/** Shared guards for the upload endpoints: signed in, consented, member of the invite's wedding. */
export async function authorizeUpload(code: string) {
  const session = await getSession();
  if (!session) return { ok: false as const, error: sg.upload.errAuth, status: 401 };
  const user = await db.user.findUnique({ where: { id: session.userId } });
  if (!user || !hasCurrentConsent(user)) return { ok: false as const, error: sg.upload.errConsent, status: 403 };
  const membership = await getMembershipByInviteCode(code, session.userId);
  if (!membership) return { ok: false as const, error: sg.upload.errMember, status: 403 };
  return { ok: true as const, user, membership };
}
