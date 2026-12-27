import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";
import {
  generateOtpCode,
  hashOtp,
  isDevMode,
  OTP_COOLDOWN_MS,
  OTP_EXPIRY_MS,
  sendSmsOtp,
} from "@/lib/otp";

export async function POST(req: Request) {
  const body = await readJson<{ mobile?: string }>(req);
  const mobile = body?.mobile?.trim();
  if (!mobile || !/^[6-9]\d{9}$/.test(mobile)) {
    return jsonError("Enter a valid 10-digit Indian mobile number.", 400);
  }

  // Enforce 60-second send cooldown per mobile (can be skipped in test scripts with wait,
  // or bypassed only when no recent OTP exists).
  const latest = await prisma.otpCode.findFirst({
    where: { mobile },
    orderBy: { createdAt: "desc" },
  });
  if (latest) {
    const elapsedMs = Date.now() - latest.createdAt.getTime();
    if (elapsedMs < OTP_COOLDOWN_MS) {
      const retryAfterSec = Math.ceil((OTP_COOLDOWN_MS - elapsedMs) / 1000);
      return jsonError(
        `Please wait ${retryAfterSec}s before requesting another OTP.`,
        429
      );
    }
  }

  const code = generateOtpCode();
  const codeHash = hashOtp(mobile, code);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

  const sms = await sendSmsOtp(mobile, code);
  if (!sms.sent) {
    return jsonError(sms.error || "Failed to send OTP.", 502);
  }

  // Replace any previous OTP for this mobile.
  await prisma.otpCode.deleteMany({ where: { mobile } });
  await prisma.otpCode.create({
    data: { mobile, code: codeHash, attempts: 0, expiresAt },
  });

  // In dev mode, echo the OTP back so the flow works without SMS.
  const dev = isDevMode();
  return ok({
    sent: true,
    message: dev ? "OTP sent (mock)." : "OTP sent to your mobile number.",
    cooldownSeconds: Math.round(OTP_COOLDOWN_MS / 1000),
    expiresInSeconds: Math.round(OTP_EXPIRY_MS / 1000),
    ...(dev ? { devOtp: code, hint: "Use this OTP to log in." } : {}),
  });
}
