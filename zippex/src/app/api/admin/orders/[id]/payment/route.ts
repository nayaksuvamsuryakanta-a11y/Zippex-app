import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";
import { events, publish } from "@/lib/sse";

const VALID_PAYMENT_STATUSES = ["pending", "paid", "cod_collected", "failed"];

async function updatePayment(req: Request, id: string) {
  const session = await getSession();
  if (!session || session.role !== "admin") return jsonError("Admins only.", 403);

  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return jsonError("Order not found.", 404);

  const body = await readJson<{ paymentStatus?: string; upiTxnRef?: string }>(req);
  const paymentStatus = body?.paymentStatus?.trim();
  if (!paymentStatus || !VALID_PAYMENT_STATUSES.includes(paymentStatus)) {
    return jsonError("Invalid paymentStatus.", 400);
  }

  const updated = await prisma.order.update({
    where: { id },
    data: {
      paymentStatus,
      ...(body?.upiTxnRef !== undefined
        ? { upiTxnRef: body.upiTxnRef.trim() || null }
        : {}),
    },
  });

  publish(events.order(order.id), {
    type: "payment_update",
    paymentStatus: updated.paymentStatus,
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
  });
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return updatePayment(req, id);
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return updatePayment(req, id);
}
