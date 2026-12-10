import { afterEach, describe, expect, it, vi } from "vitest";
import { ConsoleOtpProvider } from "./otp";

afterEach(() => vi.unstubAllEnvs());

describe("ConsoleOtpProvider", () => {
  it("accepts 000000 outside production", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const p = new ConsoleOtpProvider();
    expect(await p.verify("+966500000001", "000000")).toBe(true);
    expect(await p.verify("+966500000001", "123456")).toBe(false);
  });
  it("rejects everything in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(await new ConsoleOtpProvider().verify("+966500000001", "000000")).toBe(false);
  });
  it("logs the code on send", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    await new ConsoleOtpProvider().send("+966500000001", "sms");
    expect(log).toHaveBeenCalledWith(expect.stringContaining("000000"));
    log.mockRestore();
  });
});
