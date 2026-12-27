import crypto from "node:crypto";

export const OTP_COOLDOWN_MS = 60 * 1000;
export const OTP_EXPIRY_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

export function isDevMode(): boolean {
  return process.env.DEV_MODE === "true";
}

export function generateOtpCode(): string {
  if (isDevMode()) return "123456";
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtp(mobile: string, code: string): string {
  return crypto
    .createHash("sha256")
    .update(`${mobile}:${code}`)
    .digest("hex");
}

export function verifyOtpHash(
  mobile: string,
  code: string,
  storedHash: string
): boolean {
  const candidate = hashOtp(mobile, code);
  const a = Buffer.from(candidate, "hex");
  const b = Buffer.from(storedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Send OTP using configured SMS provider (mock in DEV_MODE=true).
 * Supported SMS_PROVIDER values: "mock" | "msg91" | "fast2sms" | "twilio".
 */
export async function sendSmsOtp(
  mobile: string,
  code: string
): Promise<{ sent: boolean; provider: string; error?: string }> {
  if (isDevMode()) {
    return { sent: true, provider: "mock" };
  }

  const provider = (process.env.SMS_PROVIDER || "mock").toLowerCase();
  const apiKey = process.env.SMS_API_KEY || "";
  const senderId = process.env.SMS_SENDER_ID || "ZIPPEX";
  const templateId = process.env.SMS_TEMPLATE_ID || "";

  if (provider === "mock") {
    console.warn(
      "[OTP] DEV_MODE is false and SMS_PROVIDER=mock; OTP was not dispatched via SMS."
    );
    return {
      sent: false,
      provider: "mock",
      error: "SMS provider is not configured for production.",
    };
  }

  if (!apiKey) {
    return {
      sent: false,
      provider,
      error: "SMS_API_KEY is missing.",
    };
  }

  try {
    if (provider === "fast2sms") {
      const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
        method: "POST",
        headers: {
          authorization: apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          route: "otp",
          variables_values: code,
          numbers: mobile,
        }),
      });
      if (!res.ok) {
        return {
          sent: false,
          provider,
          error: `Fast2SMS returned HTTP ${res.status}`,
        };
      }
      return { sent: true, provider };
    }

    if (provider === "msg91") {
      const url = new URL("https://control.msg91.com/api/v5/otp");
      url.searchParams.set("mobile", `91${mobile}`);
      url.searchParams.set("otp", code);
      url.searchParams.set("sender", senderId);
      if (templateId) url.searchParams.set("template_id", templateId);

      const res = await fetch(url.toString(), {
        method: "POST",
        headers: {
          authkey: apiKey,
          "Content-Type": "application/json",
        },
      });
      if (!res.ok) {
        return {
          sent: false,
          provider,
          error: `MSG91 returned HTTP ${res.status}`,
        };
      }
      return { sent: true, provider };
    }

    if (provider === "twilio") {
      // Expected SMS_API_KEY format: "ACxxxx:authToken" and SMS_SENDER_ID as From phone number
      const [accountSid, authToken] = apiKey.split(":");
      if (!accountSid || !authToken) {
        return {
          sent: false,
          provider,
          error: "Twilio SMS_API_KEY must be ACCOUNT_SID:AUTH_TOKEN.",
        };
      }
      const params = new URLSearchParams({
        To: `+91${mobile}`,
        From: senderId,
        Body: `Your Zippex OTP is ${code}. Valid for 5 minutes.`,
      });
      const auth = Buffer.from(`${accountSid}:${authToken}`).toString("base64");
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: params.toString(),
        }
      );
      if (!res.ok) {
        return {
          sent: false,
          provider,
          error: `Twilio returned HTTP ${res.status}`,
        };
      }
      return { sent: true, provider };
    }

    return {
      sent: false,
      provider,
      error: `Unsupported SMS_PROVIDER: ${provider}`,
    };
  } catch (err) {
    return {
      sent: false,
      provider,
      error: err instanceof Error ? err.message : "SMS send error",
    };
  }
}
