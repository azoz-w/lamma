import { z } from "zod";
import { isSafePath } from "@/lib/safe-next";

export const FEEDBACK_MAX = 2000;

export const feedbackSchema = z.object({
  text: z.string().trim().min(1).max(FEEDBACK_MAX),
});

/** The page the feedback is about; only same-origin paths, short, else "/". */
export function feedbackPath(v: unknown): string {
  return isSafePath(v) && v.length <= 200 ? v : "/";
}