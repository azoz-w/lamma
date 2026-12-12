import { z } from "zod";

const nonEmpty = z.string().trim().min(1, "must be set");

/** Variables every deployment needs. */
const base = z.object({
  DATABASE_URL: nonEmpty,
  SESSION_SECRET: z.string().min(16, "must be at least 16 characters"),
});

/** Extra rules for production: real OTP, real storage, a strong session secret. */
const production = base.extend({
  SESSION_SECRET: z.string().min(32, "must be at least 32 characters (openssl rand -base64 32)"),
  OTP_PROVIDER: z.literal("twilio", { error: 'must be "twilio" in production' }),
  TWILIO_ACCOUNT_SID: nonEmpty,
  TWILIO_AUTH_TOKEN: nonEmpty,
  TWILIO_VERIFY_SERVICE_SID: nonEmpty,
  STORAGE_DRIVER: z.literal("s3", { error: 'must be "s3" in production' }),
  S3_ENDPOINT: nonEmpty,
  S3_BUCKET: nonEmpty,
  S3_REGION: nonEmpty,
  S3_ACCESS_KEY_ID: nonEmpty,
  S3_SECRET_ACCESS_KEY: nonEmpty,
  CRON_SECRET: z.string().min(16, "must be at least 16 characters"),
});

export type Env = z.infer<typeof production>;

/**
 * Returns the problems found in `source`, as "NAME: message" lines. Empty means valid.
 * Production is strict; other environments only need the database and session secret.
 */
export function envProblems(source: Record<string, string | undefined>, isProd: boolean): string[] {
  const r = (isProd ? production : base).safeParse(source);
  if (r.success) return [];
  return r.error.issues.map((i) => `${i.path.join(".") || "env"}: ${i.message}`);
}

/** Throws one clear error listing every missing/invalid variable. Called at server start. */
export function validateEnv(source: Record<string, string | undefined> = process.env): void {
  const problems = envProblems(source, source.NODE_ENV === "production");
  if (problems.length === 0) return;
  throw new Error(
    "Invalid environment configuration:\n" +
      problems.map((p) => `  - ${p}`).join("\n") +
      "\nSee docs/DEPLOY.md for the full list of variables.",
  );
}

/** The session secret, validated. */
export function sessionSecret(): string {
  const s = process.env.SESSION_SECRET;
  const min = process.env.NODE_ENV === "production" ? 32 : 16;
  if (!s || s.length < min) throw new Error(`SESSION_SECRET must be set (>= ${min} chars)`);
  return s;
}
