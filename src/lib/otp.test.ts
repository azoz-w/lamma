import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ConsoleOtpProvider, MetaOtpProvider, OtpSendError, TwilioVerifyProvider, WhatsAppCloudProvider,
  getOtpProvider, mapGraphError, smsAvailable, type OtpProvider,
} from "./otp";
import type { OtpCodeStore } from "./otp-codes";
import { ar } from "./strings/ar";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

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

const config = { token: "tok", phoneNumberId: "123", template: "lamma_login", apiVersion: "v23.0" };
const store = (): OtpCodeStore & { invalidated: string[] } => ({
  invalidated: [],
  issue: async () => "row1",
  latest: async () => null,
  addAttempt: async () => false,
  consume: async () => false,
  async invalidate(id) {
    this.invalidated.push(id);
  },
});
const SECRET = "x".repeat(32);

describe("WhatsAppCloudProvider", () => {
  it("posts an authentication template with copy-code button to the Graph API", async () => {
    vi.stubEnv("SESSION_SECRET", SECRET);
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    await new WhatsAppCloudProvider(config, store()).send("+966500000001", "whatsapp");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://graph.facebook.com/v23.0/123/messages");
    expect(init.headers.Authorization).toBe("Bearer tok");
    const body = JSON.parse(init.body);
    const code = body.template.components[0].parameters[0].text;
    expect(code).toMatch(/^\d{6}$/);
    expect(body).toEqual({
      messaging_product: "whatsapp",
      to: "966500000001",
      type: "template",
      template: {
        name: "lamma_login",
        language: { code: "ar" },
        components: [
          { type: "body", parameters: [{ type: "text", text: code }] },
          { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
        ],
      },
    });
  });
  it("maps Graph errors, invalidates the code, and throws a user-facing message", async () => {
    vi.stubEnv("SESSION_SECRET", SECRET);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { code: 131026, message: "undeliverable" } }), { status: 400 })));
    const s = store();
    const err = await new WhatsAppCloudProvider(config, s).send("+966500000001", "whatsapp").catch((e) => e);
    expect(err).toBeInstanceOf(OtpSendError);
    expect(err.userMessage).toBe(ar.login.errWaNotOnWhatsapp);
    expect(s.invalidated).toEqual(["row1"]);
  });
});

describe("mapGraphError", () => {
  it("maps known codes and falls back to the generic message", () => {
    expect(mapGraphError(400, { code: 131026 })).toBe(ar.login.errWaNotOnWhatsapp);
    expect(mapGraphError(400, { code: 131030 })).toBe(ar.login.errWaRecipient);
    expect(mapGraphError(429)).toBe(ar.login.errWaBusy);
    expect(mapGraphError(400, { code: 190 })).toBe(ar.login.errSend);
  });
});

describe("provider selection", () => {
  const twilio = { TWILIO_ACCOUNT_SID: "AC", TWILIO_AUTH_TOKEN: "t", TWILIO_VERIFY_SERVICE_SID: "VA" };
  it("picks the provider from OTP_PROVIDER", () => {
    expect(getOtpProvider({ OTP_PROVIDER: "twilio" })).toBeInstanceOf(TwilioVerifyProvider);
    expect(getOtpProvider({ OTP_PROVIDER: "meta" })).toBeInstanceOf(MetaOtpProvider);
    expect(getOtpProvider({ OTP_PROVIDER: "console", NODE_ENV: "development" })).toBeInstanceOf(ConsoleOtpProvider);
  });
  it("accepts meta but not console in production", () => {
    expect(() => getOtpProvider({ OTP_PROVIDER: "meta", NODE_ENV: "production" })).not.toThrow();
    expect(() => getOtpProvider({ OTP_PROVIDER: "console", NODE_ENV: "production" })).toThrow();
  });
  it("offers SMS with twilio, or with meta only when Twilio is configured", () => {
    expect(smsAvailable({ OTP_PROVIDER: "twilio" })).toBe(true);
    expect(smsAvailable({ OTP_PROVIDER: "meta" })).toBe(false);
    expect(smsAvailable({ OTP_PROVIDER: "meta", ...twilio })).toBe(true);
  });
  it("meta routes whatsapp to Cloud API and sms to Twilio; rejects sms when unconfigured", async () => {
    const mk = () => ({ send: vi.fn().mockResolvedValue(undefined), verify: vi.fn().mockResolvedValue(false) }) satisfies OtpProvider;
    const wa = mk();
    const sms = mk();
    const p = new MetaOtpProvider(wa, sms);
    await p.send("+966500000001", "whatsapp");
    await p.send("+966500000001", "sms");
    expect(wa.send).toHaveBeenCalledTimes(1);
    expect(sms.send).toHaveBeenCalledTimes(1);
    await expect(new MetaOtpProvider(wa, null).send("+966500000001", "sms")).rejects.toBeInstanceOf(OtpSendError);
  });
});

describe("primaryChannel", () => {
  it("uses SMS first with Twilio only, WhatsApp otherwise", async () => {
    const { primaryChannel } = await import("@/lib/otp");
    expect(primaryChannel({ OTP_PROVIDER: "twilio" } as never)).toBe("sms");
    expect(primaryChannel({ OTP_PROVIDER: "meta" } as never)).toBe("whatsapp");
    expect(primaryChannel({ OTP_PROVIDER: "console" } as never)).toBe("whatsapp");
  });
});
