"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CustomerNav } from "@/components/CustomerNav";
import { OrderTimeline } from "@/components/OrderTimeline";
import { OrderStatusBadge } from "@/components/StatusBadge";
import { useSse } from "@/hooks/useSse";
import { formatDate, inr } from "@/lib/utils";

type OrderDetail = {
  id: string;
  orderNumber: string;
  shopName: string;
  shopMobile: string;
  status: string;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  deliveryAddress: string;
  paymentType: string;
  createdAt: string;
  updatedAt: string;
  items: {
    id: string;
    nameSnapshot: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
};

export default function CustomerOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const orderId = params?.id;

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    try {
      const res = await fetch(`/api/customer/orders/${orderId}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Order not found.");
        return;
      }
      setOrder(data);
      setError(null);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useSse(orderId ? `order:${orderId}` : null, () => {
    loadOrder();
  }, 5000);

  async function handleCancel() {
    if (!order) return;
    if (!confirm("Are you sure you want to cancel this order?")) return;
    setCancelling(true);
    setError(null);
    try {
      const res = await fetch(`/api/customer/orders/${order.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not cancel order.");
        return;
      }
      await loadOrder();
    } finally {
      setCancelling(false);
    }
  }

  const canCancel =
    order && ["placed", "accepted"].includes(order.status);

  return (
    <div className="min-h-screen">
      <CustomerNav />

      <main className="mx-auto max-w-3xl px-4 py-6">
        <Link
          href="/customer/orders"
          className="text-xs font-semibold text-slate-600 hover:text-brand-600"
        >
          ← Back to orders
        </Link>

        {loading ? (
          <div className="mt-4 h-64 animate-pulse rounded-2xl bg-white" />
        ) : !order ? (
          <div className="mt-4 card p-8 text-center">
            <p className="font-bold text-slate-900">
              {error || "Order not found"}
            </p>
            <Link href="/customer/orders" className="btn-primary mt-4">
              View all orders
            </Link>
          </div>
        ) : (
          <div className="mt-3 space-y-4">
            <section className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-semibold text-slate-500">
                    {order.orderNumber}
                  </p>
                  <h1 className="mt-0.5 text-2xl font-black text-slate-900">
                    {order.shopName}
                  </h1>
                  <p className="text-xs text-slate-500">
                    Placed {formatDate(order.createdAt)} · Shop phone:{" "}
                    <span className="font-mono">{order.shopMobile}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <OrderStatusBadge status={order.status} />
                  {canCancel && (
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={cancelling}
                      className="btn-danger px-3 py-1.5 text-xs"
                    >
                      {cancelling ? "Cancelling..." : "Cancel Order"}
                    </button>
                  )}
                </div>
              </div>

              {error && (
                <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="mt-6">
                <OrderTimeline status={order.status} />
              </div>
              <p className="mt-3 text-center text-[11px] text-slate-400">
                Live updates enabled (SSE + auto-refresh)
              </p>
            </section>

            <section className="card p-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Items
              </h2>
              <ul className="mt-3 divide-y divide-slate-100 text-sm">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between py-2.5"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">
                        {item.nameSnapshot}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        × {item.quantity} ({inr(item.unitPrice)})
                      </span>
                    </div>
                    <span className="font-bold text-slate-900">
                      {inr(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>{inr(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery fee</span>
                  <span>{inr(order.deliveryFee)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-black text-slate-900">
                  <span>Total ({order.paymentType})</span>
                  <span>{inr(order.totalAmount)}</span>
                </div>
              </div>
            </section>

            <section className="card p-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Delivery Address
              </h2>
              <p className="mt-2 text-sm text-slate-800">
                {order.deliveryAddress}
              </p>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
