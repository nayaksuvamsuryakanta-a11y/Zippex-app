import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";
import { getShopForOwner } from "@/lib/shop";
import { events, publish } from "@/lib/sse";

const TRANSITIONS: Record<string, { from: string[]; to: string }> = {
  accept: { from: ["placed"], to: "accepted" },
  reject: { from: ["placed"], to: "rejected" },
  picked_up: { from: ["accepted"], to: "picked_up" },
  delivered: { from: ["picked_up"], to: "delivered" },
};

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const { id } = await params;
  const shop = await getShopForOwner(session.id);
  if (!shop) return jsonError("Shop not found.", 404);

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order || order.shopId !== shop.id) {
    return jsonError("Order not found.", 404);
  }

  const body = await readJson<{ action?: string }>(req);
  const action = body?.action;
  const transition = TRANSITIONS[action ?? ""];
  if (!transition) return jsonError("Unknown action.", 400);

  if (!transition.from.includes(order.status)) {
    return jsonError(
      `Order cannot be ${action} from its current status (${order.status}).`,
      400
    );
  }

  // Accepting requires the shop to be open & approved.
  if (action === "accept" && (shop.status !== "approved" || !shop.isOpen)) {
    return jsonError("Your shop must be open and approved to accept orders.", 400);
  }

  // Leave accepted orders unassigned so online drivers can claim them from the pool.
  const driverId = order.driverId;

  const updated = await prisma.order.update({
    where: { id },
    data: {
      status: transition.to,
      driverId,
      ...(action === "delivered" && order.paymentType === "COD"
        ? { paymentStatus: "cod_collected" }
        : {}),
    },
  });

  // Ensure the assigned driver stays available once the delivery completes.
  if (action === "delivered" && driverId) {
    await prisma.driver.update({
      where: { id: driverId },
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
  if (action === "accept") {
    publish(events.driversPool(), {
      type: "order_available",
      order: { id: order.id, orderNumber: order.orderNumber, shopName: shop.name },
    });
  } else if (driverId) {
    publish(events.driver(driverId), {
      type: "order_update",
      order: { id: order.id, status: updated.status },
    });
  }

  return ok({ id: updated.id, status: updated.status, driverId: updated.driverId });
}
