import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDriverForSession } from "@/lib/driver";
import { jsonError, ok, readJson } from "@/lib/http";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);
  if (session.role !== "driver") return jsonError("Drivers only.", 403);

  const driver = await getDriverForSession(session);
  if (!driver) return jsonError("Driver profile not found.", 404);

  const orders = await prisma.order.findMany({
    where: { driverId: driver.id },
    select: {
      status: true,
      deliveryFee: true,
      updatedAt: true,
    },
  });

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const activeCount = orders.filter((o) =>
    ["accepted", "picked_up"].includes(o.status)
  ).length;
  const delivered = orders.filter((o) => o.status === "delivered");
  const completedToday = delivered.filter(
    (o) => o.updatedAt >= startOfToday
  ).length;
  const deliveryEarnings = delivered.reduce((sum, o) => sum + o.deliveryFee, 0);

  return ok({
    driver: {
      id: driver.id,
      name: driver.name,
      mobile: driver.mobile,
      vehicleNumber: driver.vehicleNumber,
      isAvailable: driver.isAvailable,
    },
    stats: {
      activeDeliveries: activeCount,
      completedToday,
      totalCompleted: delivered.length,
      deliveryEarnings,
    },
  });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);
  if (session.role !== "driver") return jsonError("Drivers only.", 403);

  const driver = await getDriverForSession(session);
  if (!driver) return jsonError("Driver profile not found.", 404);

  const body = await readJson<{ isAvailable?: boolean }>(req);
  const nextAvailable =
    typeof body?.isAvailable === "boolean"
      ? body.isAvailable
      : !driver.isAvailable;

  const updated = await prisma.driver.update({
    where: { id: driver.id },
    data: { isAvailable: nextAvailable },
  });

  return ok({
    driver: {
      id: updated.id,
      name: updated.name,
      mobile: updated.mobile,
      vehicleNumber: updated.vehicleNumber,
      isAvailable: updated.isAvailable,
    },
  });
}
