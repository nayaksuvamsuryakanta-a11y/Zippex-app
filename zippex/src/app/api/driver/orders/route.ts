import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getDriverForSession } from "@/lib/driver";
import { jsonError, ok } from "@/lib/http";

const ORDER_INCLUDE = {
  shop: {
    select: {
      id: true,
      name: true,
      mobile: true,
      address: true,
      pinCode: true,
    },
  },
  customer: {
    select: {
      name: true,
      mobile: true,
    },
  },
  items: {
    select: {
      id: true,
      nameSnapshot: true,
      quantity: true,
      unitPrice: true,
      lineTotal: true,
    },
  },
};

function serializeOrder(o: {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  deliveryAddress: string;
  villageSahi: string | null;
  landmark: string | null;
  paymentType: string;
  paymentStatus: string;
  upiTxnRef: string | null;
  createdAt: Date;
  updatedAt: Date;
  shop: { id: string; name: string; mobile: string; address: string; pinCode: string };
  customer: { name: string | null; mobile: string };
  items: {
    id: string;
    nameSnapshot: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
}) {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    subtotal: o.subtotal,
    deliveryFee: o.deliveryFee,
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
    customerName: o.customer.name,
    customerMobile: o.customer.mobile,
    items: o.items,
  };
}

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);
  if (session.role !== "driver") return jsonError("Drivers only.", 403);

  const driver = await getDriverForSession(session);
  if (!driver) return jsonError("Driver profile not found.", 404);

  const [availableOrders, assignedOrders] = await Promise.all([
    prisma.order.findMany({
      where: {
        status: "accepted",
        driverId: null,
        shop: { status: "approved" },
      },
      orderBy: { createdAt: "asc" },
      include: ORDER_INCLUDE,
    }),
    prisma.order.findMany({
      where: { driverId: driver.id },
      orderBy: { updatedAt: "desc" },
      include: ORDER_INCLUDE,
    }),
  ]);

  return ok({
    available: availableOrders.map(serializeOrder),
    active: assignedOrders
      .filter((o) => ["accepted", "picked_up"].includes(o.status))
      .map(serializeOrder),
    completed: assignedOrders
      .filter((o) => ["delivered", "rejected", "cancelled"].includes(o.status))
      .map(serializeOrder),
  });
}
