"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CustomerNav } from "@/components/CustomerNav";
import { OrderStatusBadge } from "@/components/StatusBadge";
import { formatDate, inr } from "@/lib/utils";

type OrderSummary = {
  id: string;
  orderNumber: string;
  shopName: string;
  status: string;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  paymentType: string;
  createdAt: string;
  itemCount: number;
};

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/customer/orders");
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
    const timer = setInterval(loadOrders, 10000);
    return () => clearInterval(timer);
  }, [loadOrders]);

  return (
    <div className="min-h-screen">
      <CustomerNav />

      <main className="mx-auto max-w-4xl px-4 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-slate-900">Your Orders</h1>
            <p className="text-sm text-slate-500">
              Track active deliveries and review order history.
            </p>
          </div>
          <Link href="/customer" className="btn-secondary text-xs">
            Order more
          </Link>
        </div>

        <section className="mt-5 space-y-3">
          {loading ? (
            <div className="h-32 animate-pulse rounded-2xl bg-white" />
          ) : orders.length === 0 ? (
            <div className="card p-12 text-center">
              <p className="text-3xl">📦</p>
              <h2 className="mt-3 text-base font-bold text-slate-900">
                No orders yet
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Place your first order from a shop in your PIN code.
              </p>
              <Link href="/customer" className="btn-primary mt-5">
                Browse shops
              </Link>
            </div>
          ) : (
            orders.map((order) => (
              <Link
                key={order.id}
                href={`/customer/orders/${order.id}`}
                className="card block p-4 transition hover:border-brand-300 hover:shadow-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-semibold text-slate-500">
                      {order.orderNumber}
                    </p>
                    <h2 className="text-base font-bold text-slate-900">
                      {order.shopName}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {formatDate(order.createdAt)} · {order.itemCount} item
                      {order.itemCount === 1 ? "" : "s"} · {order.paymentType}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <OrderStatusBadge status={order.status} />
                    <span className="text-base font-black text-slate-900">
                      {inr(order.totalAmount)}
                    </span>
                  </div>
                </div>
              </Link>
            ))
          )}
        </section>
      </main>
    </div>
  );
}
