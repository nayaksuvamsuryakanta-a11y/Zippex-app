import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, ok, readJson } from "@/lib/http";
import { events, publish } from "@/lib/sse";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const orders = await prisma.order.findMany({
    where: { customerId: session.id },
    orderBy: { createdAt: "desc" },
    include: {
      shop: { select: { name: true } },
      items: true,
    },
  });

  return ok({
    orders: orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      shopName: o.shop.name,
      status: o.status,
      subtotal: o.subtotal,
      deliveryFee: o.deliveryFee,
      totalAmount: o.totalAmount,
      paymentType: o.paymentType,
      createdAt: o.createdAt,
      itemCount: o.items.reduce((n, i) => n + i.quantity, 0),
    })),
  });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);
  if (session.role !== "customer") return jsonError("Customers only.", 403);

  const body = await readJson<{
    shopId?: string;
    items?: { menuItemId: string; quantity: number }[];
    deliveryAddress?: string;
  }>(req);

  const shopId = body?.shopId;
  const items = body?.items;
  const deliveryAddress = body?.deliveryAddress?.trim();

  if (!shopId) return jsonError("Shop is required.", 400);
  if (!items || items.length === 0) return jsonError("Cart is empty.", 400);
  if (!deliveryAddress) return jsonError("Delivery address is required.", 400);

  const shop = await prisma.shop.findUnique({ where: { id: shopId } });
  if (!shop) return jsonError("Shop not found.", 404);
  if (shop.status !== "approved") return jsonError("Shop is not available.", 400);
  if (!shop.isOpen) return jsonError("Shop is currently closed.", 400);

  // Single-shop enforcement: every line item must belong to this shop.
  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: items.map((i) => i.menuItemId) } },
  });
  const byId = new Map(menuItems.map((m) => [m.id, m]));

  for (const line of items) {
    const item = byId.get(line.menuItemId);
    if (!item) return jsonError("One or more items no longer exist.", 400);
    if (item.shopId !== shopId) {
      return jsonError(
        "Your cart contains items from another shop. Please clear the cart first.",
        409
      );
    }
    if (item.isOutOfStock) {
      return jsonError(`"${item.name}" is out of stock.`, 400);
    }
    if (!line.quantity || line.quantity < 1 || line.quantity > 99) {
      return jsonError("Invalid quantity.", 400);
    }
  }

  const setting = await prisma.platformSetting.findUnique({
    where: { id: "default" },
  });
  const commissionPct = setting?.commissionPct ?? 10;
  const defaultDeliveryFee = setting?.defaultDeliveryFee ?? 25;

  const subtotal = items.reduce((sum, line) => {
    const item = byId.get(line.menuItemId)!;
    return sum + item.price * line.quantity;
  }, 0);
  const deliveryFee = defaultDeliveryFee;
  const commissionAmount = Math.round((subtotal * commissionPct) / 100);
  const totalAmount = subtotal + deliveryFee;

  const orderNumber = `ZPX-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        orderNumber,
        customerId: session.id,
        shopId,
        status: "placed",
        subtotal,
        deliveryFee,
        commissionAmount,
        totalAmount,
        deliveryAddress,
        paymentType: "COD",
        items: {
          create: items.map((line) => {
            const item = byId.get(line.menuItemId)!;
            return {
              menuItemId: item.id,
              nameSnapshot: item.name,
              quantity: line.quantity,
              unitPrice: item.price,
              lineTotal: item.price * line.quantity,
            };
          }),
        },
      },
      include: { items: true, shop: { select: { name: true } } },
    });
    return created;
  });

  // Notify the shop and the admin panel in real time.
  publish(events.shop(shopId), {
    type: "new_order",
    order: { id: order.id, orderNumber: order.orderNumber },
  });
  publish(events.adminOrders(), {
    type: "new_order",
    order: { id: order.id, orderNumber: order.orderNumber, shopName: shop.name },
  });

  return ok({ order: serializeOrder(order) }, 201);
}

function serializeOrder(o: {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: number;
  deliveryFee: number;
  commissionAmount: number;
  totalAmount: number;
  deliveryAddress: string;
  paymentType: string;
  createdAt: Date;
  shop: { name: string };
  items: { nameSnapshot: string; quantity: number; unitPrice: number }[];
}) {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    shopName: o.shop.name,
    status: o.status,
    subtotal: o.subtotal,
    deliveryFee: o.deliveryFee,
    totalAmount: o.totalAmount,
    deliveryAddress: o.deliveryAddress,
    paymentType: o.paymentType,
    createdAt: o.createdAt,
    items: o.items,
  };
}
