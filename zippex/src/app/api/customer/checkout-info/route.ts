import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok } from "@/lib/http";
import { resolveUpiConfig } from "@/lib/upi";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const setting = await prisma.platformSetting.findUnique({
    where: { id: "default" },
  });
  const upi = resolveUpiConfig(setting ?? undefined);

  return ok({
    deliveryFee: setting?.defaultDeliveryFee ?? 25,
    upiVpaId: upi.vpaId,
    upiPayeeName: upi.payeeName,
    devMode: process.env.DEV_MODE === "true",
  });
}
