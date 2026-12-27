import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok } from "@/lib/http";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "admin") return jsonError("Admins only.", 403);

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status")?.trim();

  const orders = await prisma.order.findMany({
    where: status && status !== "all" ? { status } : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      shop: { select: { id: true, name: true, pinCode: true, mobile: true } },
      customer: { select: { id: true, name: true, mobile: true } },
      driver: { select: { id: true, name: true, mobile: true, vehicleNumber: true } },
      items: true,
    },
  });

  return ok({
    orders: orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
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
      updatedAt: o.updatedAt,
      shop: o.shop,
      customer: o.customer,
      driver: o.driver,
      items: o.items,
    })),
  });
}
