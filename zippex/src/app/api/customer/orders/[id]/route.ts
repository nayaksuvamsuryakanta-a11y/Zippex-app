import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";
import { events, publish } from "@/lib/sse";
import {
  buildUpiIntentUrl,
  generateQrDataUrl,
  resolveUpiConfig,
} from "@/lib/upi";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      shop: { select: { name: true, mobile: true, address: true } },
      items: true,
    },
  });

  if (!order) return jsonError("Order not found.", 404);
  if (order.customerId !== session.id && session.role !== "admin") {
    return jsonError("Not authorized.", 403);
  }

  let upiIntentUrl: string | null = null;
  let upiQrDataUrl: string | null = null;
  let upiVpaId: string | null = null;
  let upiPayeeName: string | null = null;

  if (order.paymentType === "UPI") {
    const setting = await prisma.platformSetting.findUnique({
      where: { id: "default" },
    });
    const upi = resolveUpiConfig(setting ?? undefined);
    upiVpaId = upi.vpaId;
    upiPayeeName = upi.payeeName;
    upiIntentUrl = buildUpiIntentUrl({
      vpaId: upi.vpaId,
      payeeName: upi.payeeName,
      amount: order.totalAmount,
      orderId: order.id,
    });
    upiQrDataUrl = await generateQrDataUrl(upiIntentUrl);
  }

  return ok({
    id: order.id,
    orderNumber: order.orderNumber,
    shopName: order.shop.name,
    shopMobile: order.shop.mobile,
    status: order.status,
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    commissionAmount: order.commissionAmount,
    totalAmount: order.totalAmount,
    deliveryAddress: order.deliveryAddress,
    villageSahi: order.villageSahi,
    landmark: order.landmark,
    paymentType: order.paymentType,
    paymentStatus: order.paymentStatus,
    upiTxnRef: order.upiTxnRef,
    upiIntentUrl,
    upiQrDataUrl,
    upiVpaId,
    upiPayeeName,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    items: order.items,
  });
}

// Cancel an order (only while it hasn't been picked up or finished).
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const { id } = await params;
  const body = await readJson<{ action?: string }>(req);
  if (body?.action !== "cancel") return jsonError("Unknown action.", 400);

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return jsonError("Order not found.", 404);
  if (order.customerId !== session.id) return jsonError("Not authorized.", 403);

  if (!["placed", "accepted"].includes(order.status)) {
    return jsonError("This order can no longer be cancelled.", 400);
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
