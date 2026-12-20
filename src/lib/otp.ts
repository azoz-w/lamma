import { ar } from "@/lib/strings/ar";
import { issueCode, verifyCode, dbOtpCodeStore, type OtpCodeStore } from "@/lib/otp-codes";

export type OtpChannel = "whatsapp" | "sms";

/** A send failure whose message is safe and useful to show the user (Arabic). */
export class OtpSendError extends Error {
  constructor(message: string, readonly userMessage: string) {
    super(message);
  }
}

export interface OtpProvider {
  send(phone: string, channel: OtpChannel): Promise<void>;
  verify(phone: string, code: string): Promise<boolean>;
}

export const DEV_CODE = "000000";

export class ConsoleOtpProvider implements OtpProvider {
  constructor() {
    // The console provider accepts a well-known code; it must never exist in production.
    if (process.env.NODE_ENV === "production") {
      throw new Error("ConsoleOtpProvider cannot be used in production; set OTP_PROVIDER=meta or twilio");
    }
  }
  async send(phone: string, channel: OtpChannel) {
    console.log(`[otp:console] code for ${phone} via ${channel}: ${DEV_CODE}`);
  }
  async verify(_phone: string, code: string) {
    return process.env.NODE_ENV !== "production" && code === DEV_CODE;
  }
}

export class TwilioVerifyProvider implements OtpProvider {
  constructor(
    private sid = process.env.TWILIO_ACCOUNT_SID ?? "",
    private token = process.env.TWILIO_AUTH_TOKEN ?? "",
    private service = process.env.TWILIO_VERIFY_SERVICE_SID ?? "",
  ) {}

  private async call(path: string, body: Record<string, string>) {
    const res = await fetch(`https://verify.twilio.com/v2/Services/${this.service}/${path}`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${this.sid}:${this.token}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams(body),
    });
    return res;
  }

  async send(phone: string, channel: OtpChannel) {
    const res = await this.call("Verifications", { To: phone, Channel: channel });
    if (!res.ok) throw new Error(`Twilio Verify send failed (${res.status})`);
  }

  async verify(phone: string, code: string) {
    const res = await this.call("VerificationCheck", { To: phone, Code: code });
    if (!res.ok) return false;
    const data = (await res.json()) as { status?: string };
    return data.status === "approved";
  }
}

type Env = Record<string, string | undefined>;

/** Maps a Graph API error to a short Arabic message for the user. */
export function mapGraphError(status: number, error?: { code?: number; error_subcode?: number; message?: string }): string {
  const code = error?.code;
  if (code === 131026 || code === 131021) return ar.login.errWaNotOnWhatsapp;
  if (code === 131030 || code === 131047 || code === 131052) return ar.login.errWaRecipient;
  if (code === 80007 || code === 130429 || code === 131056 || status === 429) return ar.login.errWaBusy;
  return ar.login.errSend;
}

export type WhatsAppConfig = { token: string; phoneNumberId: string; template: string; apiVersion: string };

export function whatsAppConfig(env: Env = process.env): WhatsAppConfig {
  return {
    token: env.WHATSAPP_TOKEN ?? "",
    phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID ?? "",
    template: env.WHATSAPP_TEMPLATE || "lamma_login",
    apiVersion: env.WHATSAPP_API_VERSION || "v23.0",
  };
}

/** Our own codes, delivered as a WhatsApp authentication template (copy-code button) via Meta's Cloud API. */
export class WhatsAppCloudProvider implements OtpProvider {
  constructor(
    private config: WhatsAppConfig = whatsAppConfig(),
    private store: OtpCodeStore = dbOtpCodeStore,
  ) {}

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async send(phone: string, _channel: OtpChannel) {
    const { code, id } = await issueCode(phone, "whatsapp", this.store);
    const c = this.config;
    const res = await fetch(`https://graph.facebook.com/${c.apiVersion}/${c.phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${c.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: phone.replace(/\D/g, ""),
        type: "template",
        template: {
          name: c.template,
          language: { code: "ar" },
          components: [
            { type: "body", parameters: [{ type: "text", text: code }] },
            { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
          ],
        },
      }),
    });
    if (!res.ok) {
      await this.store.invalidate(id);
      const body = (await res.json().catch(() => ({}))) as { error?: { code?: number; message?: string } };
      throw new OtpSendError(
        `WhatsApp Cloud send failed (${res.status}, code ${body.error?.code ?? "?"}): ${body.error?.message ?? ""}`,
        mapGraphError(res.status, body.error),
      );
    }
  }

  verify(phone: string, code: string) {
    return verifyCode(phone, code, this.store);
  }
}

/** OTP_PROVIDER=meta: WhatsApp via our own codes; SMS (if Twilio is configured) via Twilio Verify. */
export class MetaOtpProvider implements OtpProvider {
  constructor(
    private wa: OtpProvider,
    private sms: OtpProvider | null,
  ) {}

  async send(phone: string, channel: OtpChannel) {
    if (channel === "sms") {
      if (!this.sms) throw new OtpSendError("SMS is not configured", ar.login.errSmsUnavailable);
      return this.sms.send(phone, channel);
    }
    return this.wa.send(phone, channel);
  }

  async verify(phone: string, code: string) {
    if (await this.wa.verify(phone, code)) return true;
    return this.sms ? this.sms.verify(phone, code) : false;
  }
}

export const twilioConfigured = (env: Env = process.env) =>
  Boolean(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && env.TWILIO_VERIFY_SERVICE_SID);

/** Whether the login page may offer SMS as a fallback channel. */
export function smsAvailable(env: Env = process.env): boolean {
  return env.OTP_PROVIDER === "twilio" || twilioConfigured(env);
}

/**
 * Channel the login page tries first. With Twilio alone, WhatsApp through Verify needs a separate
 * sender setup, so SMS is primary; with Meta (or the dev console) WhatsApp is primary and cheapest.
 */
export function primaryChannel(env: Env = process.env): OtpChannel {
  return env.OTP_PROVIDER === "twilio" ? "sms" : "whatsapp";
}

export function getOtpProvider(env: Env = process.env): OtpProvider {
  const kind = env.OTP_PROVIDER;
  if (env.NODE_ENV === "production" && kind !== "twilio" && kind !== "meta") {
    throw new Error("OTP_PROVIDER must be meta or twilio in production");
  }
  if (kind === "twilio") return new TwilioVerifyProvider();
  if (kind === "meta") {
    return new MetaOtpProvider(new WhatsAppCloudProvider(whatsAppConfig(env)), twilioConfigured(env) ? new TwilioVerifyProvider() : null);
  }
  return new ConsoleOtpProvider();
}
