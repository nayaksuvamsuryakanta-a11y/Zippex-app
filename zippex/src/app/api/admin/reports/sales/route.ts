import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok } from "@/lib/http";

type GroupBy = "day" | "shop" | "pin";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "admin") return jsonError("Admins only.", 403);

  const { searchParams } = new URL(req.url);
  const raw = searchParams.get("groupBy") || "day";
  const groupBy: GroupBy =
    raw === "shop" || raw === "pin" || raw === "day" ? raw : "day";

  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      shop: { select: { id: true, name: true, pinCode: true } },
    },
  });

  const delivered = orders.filter((o) => o.status === "delivered");
  const buckets = new Map<
    string,
    {
      key: string;
      label: string;
      orders: number;
      grossSales: number;
      deliveryFees: number;
      commission: number;
      totalRevenue: number;
    }
  >();

  for (const o of delivered) {
    let key: string;
    let label: string;
    if (groupBy === "shop") {
      key = o.shop.id;
      label = `${o.shop.name} (${o.shop.pinCode})`;
    } else if (groupBy === "pin") {
      key = o.shop.pinCode;
      label = `PIN ${o.shop.pinCode}`;
    } else {
      key = o.createdAt.toISOString().slice(0, 10);
      label = key;
    }

    const curr = buckets.get(key) ?? {
      key,
      label,
      orders: 0,
      grossSales: 0,
      deliveryFees: 0,
      commission: 0,
      totalRevenue: 0,
    };

    curr.orders += 1;
    curr.grossSales += o.subtotal;
    curr.deliveryFees += o.deliveryFee;
    curr.commission += o.commissionAmount;
    curr.totalRevenue += o.totalAmount;
    buckets.set(key, curr);
  }

  const rows = Array.from(buckets.values()).sort((a, b) =>
    groupBy === "day" ? b.key.localeCompare(a.key) : b.totalRevenue - a.totalRevenue
  );

  const summary = {
    totalOrders: orders.length,
    deliveredOrders: delivered.length,
    activeOrders: orders.filter((o) =>
      ["placed", "accepted", "picked_up"].includes(o.status)
    ).length,
    cancelledOrders: orders.filter((o) => o.status === "cancelled").length,
    rejectedOrders: orders.filter((o) => o.status === "rejected").length,
    grossSales: delivered.reduce((s, o) => s + o.subtotal, 0),
    deliveryFees: delivered.reduce((s, o) => s + o.deliveryFee, 0),
    commission: delivered.reduce((s, o) => s + o.commissionAmount, 0),
    totalRevenue: delivered.reduce((s, o) => s + o.totalAmount, 0),
  };

  return ok({ groupBy, summary, rows });
}
