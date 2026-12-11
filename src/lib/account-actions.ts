"use server";

import { redirect } from "next/navigation";
import { destroySession, getSession, revokeAllSessions } from "@/lib/session";

export async function signOutAction() {
  await destroySession();
  redirect("/");
}

export async function signOutEverywhereAction() {
  const s = await getSession();
  if (s) await revokeAllSessions(s.userId);
  redirect("/");
}
