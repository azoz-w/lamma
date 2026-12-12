export type OtpChannel = "whatsapp" | "sms";

export interface OtpProvider {
  send(phone: string, channel: OtpChannel): Promise<void>;
  verify(phone: string, code: string): Promise<boolean>;
}

export const DEV_CODE = "000000";

export class ConsoleOtpProvider implements OtpProvider {
  constructor() {
    // The console provider accepts a well-known code; it must never exist in production.
    if (process.env.NODE_ENV === "production") {
      throw new Error("ConsoleOtpProvider cannot be used in production; set OTP_PROVIDER=twilio");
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

export function getOtpProvider(): OtpProvider {
  if (process.env.NODE_ENV === "production" && process.env.OTP_PROVIDER !== "twilio") {
    throw new Error("OTP_PROVIDER must be twilio in production");
  }
  return process.env.OTP_PROVIDER === "twilio" ? new TwilioVerifyProvider() : new ConsoleOtpProvider();
}
