import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDriverForSession } from "@/lib/driver";
import { jsonError, ok, readJson } from "@/lib/http";
import { events, publish } from "@/lib/sse";

const DRIVER_TRANSITIONS: Record<string, { from: string[]; to: string }> = {
  picked_up: { from: ["accepted"], to: "picked_up" },
  delivered: { from: ["picked_up"], to: "delivered" },
};

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);
  if (session.role !== "driver") return jsonError("Drivers only.", 403);

  const driver = await getDriverForSession(session);
  if (!driver) return jsonError("Driver profile not found.", 404);

  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return jsonError("Order not found.", 404);
  if (order.driverId !== driver.id) {
    return jsonError("You are not assigned to this order.", 403);
  }

  const body = await readJson<{ status?: string; action?: string }>(req);
  const nextKey = body?.status ?? body?.action ?? "";
  const transition = DRIVER_TRANSITIONS[nextKey];
  if (!transition) {
    return jsonError(
      'Invalid status transition. Allowed values: "picked_up" or "delivered".',
      400
    );
  }

  if (!transition.from.includes(order.status)) {
    return jsonError(
      `Order cannot transition from "${order.status}" to "${transition.to}".`,
      400
    );
  }

  const updated = await prisma.order.update({
    where: { id },
    data: {
      status: transition.to,
      ...(transition.to === "delivered" && order.paymentType === "COD"
        ? { paymentStatus: "cod_collected" }
        : {}),
    },
  });

  if (transition.to === "delivered") {
    await prisma.driver.update({
      where: { id: driver.id },
      data: { isAvailable: true },
    });
  }

  publish(events.order(order.id), { type: "status", status: updated.status });
  publish(events.shop(order.shopId), {
    type: "order_update",
    order: { id: order.id, status: updated.status },
  });
  publish(events.adminOrders(), {
    type: "order_update",
    order: { id: order.id, status: updated.status },
  });
  publish(events.driver(driver.id), {
    type: "order_update",
    order: { id: order.id, status: updated.status },
  });

  return ok({
    id: updated.id,
    status: updated.status,
    driverId: updated.driverId,
  });
}
