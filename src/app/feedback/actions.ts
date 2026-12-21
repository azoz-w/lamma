"use server";

import { db } from "@/lib/db";
import { feedbackPath, feedbackSchema } from "@/lib/feedback-logic";
import { limitFeedback } from "@/lib/rate-limit";
import { getSession } from "@/lib/session";
import { feedback as t } from "@/lib/strings/guests";

export type FeedbackState = { error?: string; sent?: boolean };

export async function submitFeedbackAction(_prev: FeedbackState, fd: FormData): Promise<FeedbackState> {
  const parsed = feedbackSchema.safeParse({ text: fd.get("text") });
  if (!parsed.success) {
    const long = parsed.error.issues.some((i) => i.code === "too_big");
    return { error: long ? t.errLong : t.errEmpty };
  }
  const session = await getSession();
  const userId = session?.userId ?? null;
  const limited = await limitFeedback(userId);
  if (!limited.ok) return { error: t.errLimited };
  await db.feedback.create({ data: { userId, path: feedbackPath(fd.get("path")), text: parsed.data.text } });
  return { sent: true };
}