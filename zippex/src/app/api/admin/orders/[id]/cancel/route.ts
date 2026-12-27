import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok } from "@/lib/http";
import { events, publish } from "@/lib/sse";

async function cancelOrder(id: string) {
  const session = await getSession();
  if (!session || session.role !== "admin") return jsonError("Admins only.", 403);

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return jsonError("Order not found.", 404);

  if (["delivered", "rejected", "cancelled"].includes(order.status)) {
    return jsonError(
      `Order cannot be cancelled from status "${order.status}".`,
      400
    );
  }

  const updated = await prisma.order.update({
    where: { id },
    data: { status: "cancelled" },
  });

  if (order.driverId) {
    await prisma.driver.update({
      where: { id: order.driverId },
      data: { isAvailable: true },
    });
  }

  publish(events.order(order.id), { type: "status", status: "cancelled" });
  publish(events.shop(order.shopId), {
    type: "order_update",
    order: { id: order.id, status: "cancelled" },
  });
  publish(events.adminOrders(), {
    type: "order_update",
    order: { id: order.id, status: "cancelled" },
  });
  if (order.driverId) {
    publish(events.driver(order.driverId), {
      type: "order_update",
      order: { id: order.id, status: "cancelled" },
    });
  } else {
    publish(events.driversPool(), {
      type: "order_update",
      order: { id: order.id, status: "cancelled" },
    });
  }

  return ok({ id: updated.id, status: updated.status });
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return cancelOrder(id);
}

export async function PATCH(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return cancelOrder(id);
}
