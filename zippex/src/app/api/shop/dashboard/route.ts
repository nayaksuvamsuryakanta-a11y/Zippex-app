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
    select: {
      status: true,
      subtotal: true,
      deliveryFee: true,
      commissionAmount: true,
    },
  });

  const delivered = orders.filter((o) => o.status === "delivered");
  const grossSales = delivered.reduce((s, o) => s + o.subtotal, 0);
  const commissionTotal = delivered.reduce((s, o) => s + o.commissionAmount, 0);
  const deliveryFeeTotal = delivered.reduce((s, o) => s + o.deliveryFee, 0);
  // Earnings = gross sales - admin commission - delivery fees (as configured).
  const netEarnings = grossSales - commissionTotal - deliveryFeeTotal;

  return ok({
    shop: {
      id: shop.id,
      name: shop.name,
      status: shop.status,
      isOpen: shop.isOpen,
    },
    stats: {
      totalOrders: orders.length,
      pendingOrders: orders.filter((o) => o.status === "placed").length,
      deliveredOrders: delivered.length,
      grossSales,
      commissionTotal,
      deliveryFeeTotal,
      netEarnings,
    },
  });
}
