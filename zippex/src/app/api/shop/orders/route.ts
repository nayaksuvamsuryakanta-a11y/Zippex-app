import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok } from "@/lib/http";
import { getShopForOwner } from "@/lib/shop";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const shop = await getShopForOwner(session.id);
  if (!shop) return jsonError("Shop not found.", 404);

  const orders = await prisma.order.findMany({
    where: { shopId: shop.id },
    orderBy: { createdAt: "desc" },
    include: {
      items: true,
      customer: { select: { name: true, mobile: true } },
      driver: { select: { name: true, mobile: true } },
    },
  });

  return ok({
    orders: orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customer.name,
      customerMobile: o.customer.mobile,
      status: o.status,
      subtotal: o.subtotal,
      deliveryFee: o.deliveryFee,
      commissionAmount: o.commissionAmount,
      totalAmount: o.totalAmount,
      deliveryAddress: o.deliveryAddress,
      villageSahi: o.villageSahi,
      landmark: o.landmark,
      paymentType: o.paymentType,
      paymentStatus: o.paymentStatus,
      upiTxnRef: o.upiTxnRef,
      createdAt: o.createdAt,
      driver: o.driver ? { name: o.driver.name, mobile: o.driver.mobile } : null,
      items: o.items,
    })),
  });
}
