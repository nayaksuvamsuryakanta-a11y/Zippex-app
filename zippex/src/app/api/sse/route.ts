import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { subscribe } from "@/lib/sse";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return jsonError("Not authenticated.", 401);

  const { searchParams } = new URL(req.url);
  const channel = searchParams.get("channel")?.trim();
  if (!channel) return jsonError("Channel is required.", 400);

  if (channel === "admin:orders") {
    if (session.role !== "admin") return jsonError("Admins only.", 403);
  } else if (channel === "drivers:pool") {
    if (session.role !== "driver" && session.role !== "admin") {
      return jsonError("Drivers only.", 403);
    }
  } else if (channel.startsWith("driver:")) {
    const driverId = channel.slice("driver:".length);
    const driver = await prisma.driver.findUnique({
      where: { id: driverId },
      select: { id: true, userId: true, mobile: true },
    });
    if (!driver) return jsonError("Driver not found.", 404);
    const allowed =
      session.role === "admin" ||
      driver.id === session.driverId ||
      driver.userId === session.id ||
      (session.role === "driver" && driver.mobile === session.mobile);
    if (!allowed) return jsonError("Not authorized.", 403);
  } else if (channel.startsWith("shop:")) {
    const shopId = channel.slice("shop:".length);
    const shop = await prisma.shop.findUnique({
      where: { id: shopId },
      select: { ownerUserId: true },
    });
    if (!shop) return jsonError("Shop not found.", 404);
    if (shop.ownerUserId !== session.id && session.role !== "admin") {
      return jsonError("Not authorized.", 403);
    }
  } else if (channel.startsWith("order:")) {
    const orderId = channel.slice("order:".length);
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: {
        customerId: true,
        driverId: true,
        shop: { select: { ownerUserId: true } },
        driver: { select: { userId: true, mobile: true } },
      },
    });
    if (!order) return jsonError("Order not found.", 404);
    const allowed =
      session.role === "admin" ||
      order.customerId === session.id ||
      order.shop.ownerUserId === session.id ||
      (Boolean(order.driverId) && order.driverId === session.driverId) ||
      (order.driver?.userId === session.id) ||
      (session.role === "driver" && order.driver?.mobile === session.mobile);
    if (!allowed) return jsonError("Not authorized.", 403);
  } else {
    return jsonError("Invalid channel.", 400);
  }

  const encoder = new TextEncoder();
  let cleanup: (() => void) | null = null;

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;

      const send = (payload: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(payload));
        } catch {
          closed = true;
        }
      };

      send(`data: ${JSON.stringify({ type: "connected", channel })}\n\n`);

      const unsub = subscribe(channel, (data) => {
        send(`data: ${JSON.stringify(data)}\n\n`);
      });

      const heartbeat = setInterval(() => {
        send(": keepalive\n\n");
      }, 20000);

      cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsub();
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      };

      req.signal.addEventListener("abort", () => cleanup?.());
    },
    cancel() {
      cleanup?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
