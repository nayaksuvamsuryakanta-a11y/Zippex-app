import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";
import { setSessionCookie, type SessionUser } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const body = await readJson<{ mobile?: string; code?: string }>(req);
  const mobile = body?.mobile?.trim();
  const code = body?.code?.trim();
  if (!mobile || !code) return jsonError("Mobile and OTP are required.", 400);

  const record = await prisma.otpCode.findFirst({
    where: { mobile, code },
    orderBy: { createdAt: "desc" },
  });
  if (!record || record.expiresAt < new Date()) {
    return jsonError("Invalid or expired OTP.", 401);
  }

  await prisma.otpCode.deleteMany({ where: { mobile } });

  // Find existing user, or create a new customer.
  let user = await prisma.user.findUnique({ where: { mobile } });
  if (!user) {
    user = await prisma.user.create({
      data: { mobile, name: "Zippex User", role: "customer" },
    });
  }

  let driverId: string | null = null;
  if (user.role === "driver") {
    const driver =
      (await prisma.driver.findUnique({ where: { userId: user.id } })) ??
      (await prisma.driver.findUnique({ where: { mobile: user.mobile } }));
    driverId = driver?.id ?? null;
  }

  const session: SessionUser = {
    id: user.id,
    mobile: user.mobile,
    role: user.role,
    name: user.name,
    driverId,
  };

  const redirect =
    {
      customer: "/customer",
      shop: "/shop",
      admin: "/admin",
      driver: "/driver",
    }[user.role as "customer" | "shop" | "admin" | "driver"] ?? "/customer";

  const res = ok({ user: session, redirect });
  await setSessionCookie(res as NextResponse, session);
  return res;
}
