import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";

const DEV_MODE = process.env.DEV_MODE === "true";

function generateCode(): string {
  if (DEV_MODE) return "123456";
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function POST(req: Request) {
  const body = await readJson<{ mobile?: string }>(req);
  const mobile = body?.mobile?.trim();
  if (!mobile || !/^[6-9]\d{9}$/.test(mobile)) {
    return jsonError("Enter a valid 10-digit Indian mobile number.", 400);
  }

  const code = generateCode();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  // Replace any previous OTP for this mobile.
  await prisma.otpCode.deleteMany({ where: { mobile } });
  await prisma.otpCode.create({ data: { mobile, code, expiresAt } });

  // In dev mode, echo the OTP back so the flow works without SMS.
  return ok({
    sent: true,
    message: "OTP sent (mock).",
    ...(DEV_MODE ? { devOtp: code, hint: "Use this OTP to log in." } : {}),
  });
}
