import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDriverForSession } from "@/lib/driver";
import { jsonError, ok } from "@/lib/http";
import { events, publish } from "@/lib/sse";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);
  if (session.role !== "driver") return jsonError("Drivers only.", 403);

  const driver = await getDriverForSession(session);
  if (!driver) return jsonError("Driver profile not found.", 404);
  if (!driver.isAvailable) {
    return jsonError(
      "You are offline. Switch to Online before claiming deliveries.",
      400
    );
  }

  const { id } = await params;

  const claimed = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({
      where: { id },
      include: { shop: { select: { status: true } } },
    });
    if (!existing) return { error: "Order not found.", status: 404 as const };
    if (existing.shop.status !== "approved") {
      return { error: "Order shop is not approved.", status: 400 as const };
    }
    if (existing.status !== "accepted") {
      return {
        error: `Order cannot be claimed from status "${existing.status}".`,
        status: 400 as const,
      };
    }

    // Atomic conditional update prevents two drivers from claiming the same order.
    const res = await tx.order.updateMany({
      where: {
        id,
        status: "accepted",
        driverId: null,
      },
      data: { driverId: driver.id },
    });

    if (res.count === 0) {
      return {
        error: "Order was already claimed by another driver.",
        status: 409 as const,
      };
    }

    const updated = await tx.order.findUnique({ where: { id } });
    return { order: updated! };
  });

  if ("error" in claimed) {
    return jsonError(claimed.error ?? "Could not claim order.", claimed.status);
  }

  const order = claimed.order;

  publish(events.order(order.id), {
    type: "driver_assigned",
    driver: { name: driver.name, mobile: driver.mobile },
  });
  publish(events.shop(order.shopId), {
    type: "order_update",
    order: { id: order.id, status: order.status, driverId: driver.id },
  });
  publish(events.adminOrders(), {
    type: "order_update",
    order: { id: order.id, status: order.status, driverId: driver.id },
  });
  publish(events.driversPool(), {
    type: "order_claimed",
    orderId: order.id,
  });
  publish(events.driver(driver.id), {
    type: "order_assigned",
    orderId: order.id,
  });

  return ok({
    id: order.id,
    status: order.status,
    driverId: driver.id,
  });
}
