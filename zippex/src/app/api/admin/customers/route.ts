import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok } from "@/lib/http";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") return jsonError("Admins only.", 403);

  const customers = await prisma.user.findMany({
    where: { role: "customer" },
    orderBy: { createdAt: "desc" },
    include: {
      customerOrders: {
        select: { status: true, totalAmount: true },
      },
    },
  });

  return ok({
    customers: customers.map((c) => {
      const deliveredSpend = c.customerOrders
        .filter((o) => o.status === "delivered")
        .reduce((sum, o) => sum + o.totalAmount, 0);
      return {
        id: c.id,
        name: c.name,
        mobile: c.mobile,
        activePinCode: c.activePinCode,
        deliveryAddress: c.deliveryAddress,
        orderCount: c.customerOrders.length,
        deliveredSpend,
        createdAt: c.createdAt,
      };
    }),
  });
}
