import "server-only";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { isAdminPhone } from "@/lib/admin";
import { getSession } from "@/lib/session";

/** 404 for everyone who is not signed in as a phone listed in ADMIN_PHONES. */
export async function requireAdmin() {
  const session = await getSession();
  const user = session ? await db.user.findUnique({ where: { id: session.userId } }) : null;
  if (!user || !isAdminPhone(user.phone)) notFound();
  return user;
}
