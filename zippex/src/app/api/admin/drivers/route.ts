import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok } from "@/lib/http";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") return jsonError("Admins only.", 403);

  const drivers = await prisma.driver.findMany({
    orderBy: { name: "asc" },
    include: {
      orders: {
        select: { id: true, status: true },
      },
    },
  });

  return ok({
    drivers: drivers.map((d) => ({
      id: d.id,
      name: d.name,
      mobile: d.mobile,
      vehicleNumber: d.vehicleNumber,
      isAvailable: d.isAvailable,
      totalDeliveries: d.orders.filter((o) => o.status === "delivered").length,
      activeOrders: d.orders.filter((o) =>
        ["accepted", "picked_up"].includes(o.status)
      ).length,
    })),
  });
}
