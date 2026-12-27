import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") return jsonError("Admins only.", 403);

  const settings = await prisma.platformSetting.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default", commissionPct: 10, defaultDeliveryFee: 25 },
  });

  return ok({ settings });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "admin") return jsonError("Admins only.", 403);

  const body = await readJson<{
    commissionPct?: number;
    defaultDeliveryFee?: number;
  }>(req);

  const data: { commissionPct?: number; defaultDeliveryFee?: number } = {};

  if (body?.commissionPct !== undefined) {
    const pct = Number(body.commissionPct);
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
      return jsonError("Commission % must be between 0 and 100.", 400);
    }
    data.commissionPct = Math.round(pct);
  }

  if (body?.defaultDeliveryFee !== undefined) {
    const fee = Number(body.defaultDeliveryFee);
    if (!Number.isFinite(fee) || fee < 0 || fee > 5000) {
      return jsonError("Delivery fee must be between 0 and 5000.", 400);
    }
    data.defaultDeliveryFee = Math.round(fee);
  }

  if (Object.keys(data).length === 0) {
    return jsonError("No valid settings provided.", 400);
  }

  const settings = await prisma.platformSetting.upsert({
    where: { id: "default" },
    update: data,
    create: {
      id: "default",
      commissionPct: data.commissionPct ?? 10,
      defaultDeliveryFee: data.defaultDeliveryFee ?? 25,
    },
  });

  return ok({ settings });
}
