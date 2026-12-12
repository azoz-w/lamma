import { afterEach, describe, expect, it, vi } from "vitest";
import { ConsoleOtpProvider, getOtpProvider } from "./otp";

afterEach(() => vi.unstubAllEnvs());

describe("ConsoleOtpProvider", () => {
  it("accepts 000000 outside production", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const p = new ConsoleOtpProvider();
    expect(await p.verify("+966500000001", "000000")).toBe(true);
    expect(await p.verify("+966500000001", "123456")).toBe(false);
  });
  it("cannot be constructed in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(() => new ConsoleOtpProvider()).toThrow(/production/);
  });
  it("getOtpProvider refuses the console provider in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("OTP_PROVIDER", "console");
    expect(() => getOtpProvider()).toThrow();
    vi.stubEnv("OTP_PROVIDER", "");
    expect(() => getOtpProvider()).toThrow();
  });
  it("logs the code on send", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await new ConsoleOtpProvider().send("+966500000001", "sms");
    expect(log).toHaveBeenCalledWith(expect.stringContaining("000000"));
    log.mockRestore();
  });
});
