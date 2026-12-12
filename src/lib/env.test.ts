import { describe, expect, it } from "vitest";
import { envProblems, validateEnv } from "./env";

const good = {
  DATABASE_URL: "postgresql://x",
  SESSION_SECRET: "a".repeat(32),
  OTP_PROVIDER: "twilio",
  TWILIO_ACCOUNT_SID: "AC1",
  TWILIO_AUTH_TOKEN: "t",
  TWILIO_VERIFY_SERVICE_SID: "VA1",
  STORAGE_DRIVER: "s3",
  S3_ENDPOINT: "https://a.r2.cloudflarestorage.com",
  S3_BUCKET: "lamma-photos",
  S3_REGION: "auto",
  S3_ACCESS_KEY_ID: "k",
  S3_SECRET_ACCESS_KEY: "s",
  CRON_SECRET: "c".repeat(20),
};

describe("env validation", () => {
  it("accepts a complete production config", () => {
    expect(envProblems(good, true)).toEqual([]);
  });
  it("lists every missing production variable", () => {
    const p = envProblems({ DATABASE_URL: "x", SESSION_SECRET: "short" }, true).join("\n");
    for (const k of ["SESSION_SECRET", "OTP_PROVIDER", "TWILIO_AUTH_TOKEN", "STORAGE_DRIVER", "S3_BUCKET", "CRON_SECRET"]) {
      expect(p).toContain(k);
    }
  });
  it("rejects console OTP and local storage in production", () => {
    const p = envProblems({ ...good, OTP_PROVIDER: "console", STORAGE_DRIVER: "local" }, true).join("\n");
    expect(p).toContain("OTP_PROVIDER");
    expect(p).toContain("STORAGE_DRIVER");
  });
  it("is lenient outside production", () => {
    expect(envProblems({ DATABASE_URL: "x", SESSION_SECRET: "a".repeat(16) }, false)).toEqual([]);
    expect(envProblems({}, false).length).toBe(2);
  });
  it("validateEnv throws a readable message in production", () => {
    expect(() => validateEnv({ NODE_ENV: "production" })).toThrow(/Invalid environment configuration[\s\S]*DATABASE_URL/);
  });
});
