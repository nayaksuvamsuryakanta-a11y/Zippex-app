import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";
import { events, publish } from "@/lib/sse";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return jsonError("Order not found.", 404);
  if (order.customerId !== session.id) return jsonError("Not authorized.", 403);
  if (order.paymentType !== "UPI") {
    return jsonError("This order uses Cash on Delivery.", 400);
  }
  if (["cancelled", "rejected"].includes(order.status)) {
    return jsonError("Cannot confirm payment for a cancelled/rejected order.", 400);
  }

  const body = await readJson<{ upiTxnRef?: string; confirmPaid?: boolean }>(req);
  const upiTxnRef = body?.upiTxnRef?.trim();
  const isDev = process.env.DEV_MODE === "true";

  if (!upiTxnRef && !body?.confirmPaid) {
    return jsonError("Enter a UPI transaction reference (UTR).", 400);
  }
  if (upiTxnRef && upiTxnRef.length < 4) {
    return jsonError("Enter a valid UTR / transaction reference.", 400);
  }

  const nextStatus =
    isDev || order.paymentStatus === "paid" ? "paid" : "pending";

  const updated = await prisma.order.update({
    where: { id },
    data: {
      upiTxnRef: upiTxnRef || order.upiTxnRef || (isDev ? `DEV-UPI-${Date.now()}` : null),
      paymentStatus: nextStatus,
    },
  });

  publish(events.order(order.id), {
    type: "payment_update",
    paymentStatus: updated.paymentStatus,
    upiTxnRef: updated.upiTxnRef,
  });
  publish(events.shop(order.shopId), {
    type: "order_update",
    order: { id: order.id, paymentStatus: updated.paymentStatus },
  });
  publish(events.adminOrders(), {
    type: "order_update",
    order: { id: order.id, paymentStatus: updated.paymentStatus },
  });
  if (order.driverId) {
    publish(events.driver(order.driverId), {
      type: "order_update",
      order: { id: order.id, paymentStatus: updated.paymentStatus },
    });
  }

  return ok({
    id: updated.id,
    paymentType: updated.paymentType,
    paymentStatus: updated.paymentStatus,
    upiTxnRef: updated.upiTxnRef,
    message:
      updated.paymentStatus === "paid"
        ? "UPI payment confirmed."
        : "UTR submitted. Waiting for admin verification.",
  });
}
