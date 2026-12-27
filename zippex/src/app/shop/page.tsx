"use client";

import { useCallback, useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { PaymentBadge } from "@/components/PaymentBadge";
import {
  ShopMenuManager,
  type ShopMenuItem,
} from "@/components/ShopMenuManager";
import { ShopRegistration } from "@/components/ShopRegistration";
import {
  OpenClosedBadge,
  OrderStatusBadge,
  ShopStatusBadge,
} from "@/components/StatusBadge";
import { useSse } from "@/hooks/useSse";
import { tr, useLang } from "@/lib/i18n";
import { formatDate, inr } from "@/lib/utils";

type ShopInfo = {
  id: string;
  name: string;
  mobile: string;
  address: string;
  pinCode: string;
  fssaiNumber: string;
  status: string;
  isOpen: boolean;
  imageUrl: string | null;
};

type ShopStats = {
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  grossSales: number;
  commissionTotal: number;
  deliveryFeeTotal: number;
  netEarnings: number;
};

type ShopOrder = {
  id: string;
  orderNumber: string;
  customerName: string | null;
  customerMobile: string;
  status: string;
  subtotal: number;
  deliveryFee: number;
  commissionAmount: number;
  totalAmount: number;
  deliveryAddress: string;
  paymentType: string;
  paymentStatus: string;
  upiTxnRef: string | null;
  createdAt: string;
  driver: { name: string; mobile: string } | null;
  items: {
    id: string;
    nameSnapshot: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
};

type Tab = "orders" | "menu" | "history";

export default function ShopDashboardPage() {
  const [lang] = useLang();
  const [tab, setTab] = useState<Tab>("orders");
  const [shop, setShop] = useState<ShopInfo | null | undefined>(undefined);
  const [stats, setStats] = useState<ShopStats | null>(null);
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [items, setItems] = useState<ShopMenuItem[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const meRes = await fetch("/api/shop/me");
    if (!meRes.ok) return;
    const meData = await meRes.json();
    const s: ShopInfo | null = meData.shop ?? null;
    setShop(s);
    if (!s) return;

    const [dashRes, ordRes, itemRes] = await Promise.all([
      fetch("/api/shop/dashboard"),
      fetch("/api/shop/orders"),
      fetch("/api/shop/items"),
    ]);

    if (dashRes.ok) {
      const d = await dashRes.json();
      setStats(d.stats);
    }
    if (ordRes.ok) {
      const o = await ordRes.json();
      setOrders(o.orders || []);
    }
    if (itemRes.ok) {
      const i = await itemRes.json();
      setItems(i.items || []);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useSse(
    shop?.id ? `shop:${shop.id}` : null,
    (evt) => {
      const e = evt as { type?: string; order?: { orderNumber?: string } };
      if (e?.type === "new_order") {
        setToast(
          `New order received${
            e.order?.orderNumber ? `: ${e.order.orderNumber}` : ""
          }!`
        );
        setTimeout(() => setToast(null), 5000);
      }
      loadAll();
    },
    7000
  );

  async function toggleOpen() {
    if (!shop) return;
    setToggling(true);
    setError(null);
    try {
      const res = await fetch("/api/shop/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOpen: !shop.isOpen }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not toggle shop status.");
        return;
      }
      await loadAll();
    } finally {
      setToggling(false);
    }
  }

  async function orderAction(
    orderId: string,
    action: "accept" | "reject" | "picked_up" | "delivered"
  ) {
    setBusyOrderId(orderId);
    setError(null);
    try {
      const res = await fetch(`/api/shop/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update order.");
        return;
      }
      await loadAll();
    } finally {
      setBusyOrderId(null);
    }
  }

  const incomingOrders = orders.filter((o) =>
    ["placed", "accepted", "picked_up"].includes(o.status)
  );
  const historyOrders = orders.filter((o) =>
    ["delivered", "rejected", "cancelled"].includes(o.status)
  );

  return (
    <div className="min-h-screen">
      <Navbar role="shop" userLabel={shop?.name} />

      <main className="mx-auto max-w-6xl px-4 py-6">
        {toast && (
          <div className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900 shadow-sm">
            🔔 {toast}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        {shop === undefined ? (
          <div className="h-48 animate-pulse rounded-2xl bg-white" />
        ) : shop === null ? (
          <ShopRegistration onCreated={loadAll} />
        ) : shop.status !== "approved" ? (
          <div className="mx-auto max-w-xl card p-8 text-center">
            <ShopStatusBadge status={shop.status} />
            <h1 className="mt-4 text-2xl font-black text-slate-900">
              {shop.name}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              {shop.status === "pending"
                ? "Your shop is awaiting admin approval. Once approved, it will appear to customers in your PIN code and you can go online to accept orders."
                : shop.status === "blocked"
                ? "Your shop has been blocked by the platform admin."
                : "Your shop application was rejected. Please contact the admin."}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-left text-xs">
              <div>
                <p className="text-slate-500">PIN Code</p>
                <p className="font-mono font-bold text-slate-900">
                  {shop.pinCode}
                </p>
              </div>
              <div>
                <p className="text-slate-500">FSSAI</p>
                <p className="font-mono font-bold text-slate-900">
                  {shop.fssaiNumber}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-slate-500">Address</p>
                <p className="font-semibold text-slate-900">{shop.address}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Shop Header */}
            <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black text-slate-900">
                    {shop.name}
                  </h1>
                  <ShopStatusBadge status={shop.status} />
                  <OpenClosedBadge isOpen={shop.isOpen} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  PIN {shop.pinCode} · {shop.address} · FSSAI{" "}
                  <span className="font-mono">{shop.fssaiNumber}</span>
                </p>
              </div>
              <button
                type="button"
                disabled={toggling}
                onClick={toggleOpen}
                className={shop.isOpen ? "btn-secondary" : "btn-success"}
              >
                {toggling
                  ? "Updating..."
                  : shop.isOpen
                  ? tr("goOffline", lang)
                  : tr("goOnline", lang)}
              </button>
            </section>

            {/* Earnings Summary */}
            {stats && (
              <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="card p-4">
                  <p className="text-xs font-semibold text-slate-500">
                    Gross Sales (Delivered)
                  </p>
                  <p className="mt-1 text-2xl font-black text-slate-900">
                    {inr(stats.grossSales)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {stats.deliveredOrders} delivered · {stats.pendingOrders}{" "}
                    incoming
                  </p>
                </div>
                <div className="card p-4">
                  <p className="text-xs font-semibold text-slate-500">
                    Admin Commission
                  </p>
                  <p className="mt-1 text-2xl font-black text-amber-700">
                    −{inr(stats.commissionTotal)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Platform commission on delivered
                  </p>
                </div>
                <div className="card p-4">
                  <p className="text-xs font-semibold text-slate-500">
                    Delivery Fees
                  </p>
                  <p className="mt-1 text-2xl font-black text-slate-700">
                    −{inr(stats.deliveryFeeTotal)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Deducted per delivered order
                  </p>
                </div>
                <div className="card border-emerald-200 bg-emerald-50/70 p-4">
                  <p className="text-xs font-semibold text-emerald-800">
                    Net Earnings
                  </p>
                  <p className="mt-1 text-2xl font-black text-emerald-900">
                    {inr(stats.netEarnings)}
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-700">
                    {stats.totalOrders} total orders
                  </p>
                </div>
              </section>
            )}

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
              <button
                type="button"
                onClick={() => setTab("orders")}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  tab === "orders"
                    ? "bg-brand-600 text-white"
                    : "bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {tr("liveOrders", lang)} ({incomingOrders.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("menu")}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  tab === "menu"
                    ? "bg-brand-600 text-white"
                    : "bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {tr("menu", lang)} ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("history")}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  tab === "history"
                    ? "bg-brand-600 text-white"
                    : "bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {tr("orderHistory", lang)} ({historyOrders.length})
              </button>
            </div>

            {tab === "menu" ? (
              <ShopMenuManager items={items} onChanged={loadAll} />
            ) : (
              <section className="space-y-4">
                {(tab === "orders" ? incomingOrders : historyOrders).length ===
                0 ? (
                  <div className="card p-12 text-center text-sm text-slate-500">
                    {tab === "orders"
                      ? "No incoming or active orders right now. Live updates are active."
                      : "No past orders yet."}
                  </div>
                ) : (
                  (tab === "orders" ? incomingOrders : historyOrders).map(
                    (order) => (
                      <div key={order.id} className="card p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-bold text-slate-500">
                                {order.orderNumber}
                              </span>
                              <OrderStatusBadge status={order.status} />
                              <PaymentBadge
                                paymentType={order.paymentType}
                                paymentStatus={order.paymentStatus}
                              />
                            </div>
                            <p className="mt-1 text-sm font-bold text-slate-900">
                              {order.customerName || "Customer"} ·{" "}
                              <span className="font-mono text-xs font-semibold text-slate-600">
                                {order.customerMobile}
                              </span>
                            </p>
                            <p className="text-xs text-slate-500">
                              {formatDate(order.createdAt)} ·{" "}
                              {order.deliveryAddress}
                            </p>
                            {order.driver && (
                              <p className="mt-1 text-xs font-semibold text-indigo-700">
                                Driver: {order.driver.name} ({order.driver.mobile}
                                )
                              </p>
                            )}
                          </div>

                          <div className="text-right">
                            <p className="text-lg font-black text-slate-900">
                              {inr(order.totalAmount)}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Subtotal {inr(order.subtotal)} · Fee{" "}
                              {inr(order.deliveryFee)} · {order.paymentType}
                            </p>
                          </div>
                        </div>

                        <ul className="mt-3 flex flex-wrap gap-2">
                          {order.items.map((it) => (
                            <li
                              key={it.id}
                              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800"
                            >
                              {it.nameSnapshot} × {it.quantity} (
                              {inr(it.lineTotal)})
                            </li>
                          ))}
                        </ul>

                        {tab === "orders" && (
                          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                            {order.status === "placed" && (
                              <>
                                <button
                                  type="button"
                                  disabled={busyOrderId === order.id}
                                  onClick={() => orderAction(order.id, "accept")}
                                  className="btn-success px-4 py-2 text-xs"
                                >
                                  {tr("acceptOrder", lang)}
                                </button>
                                <button
                                  type="button"
                                  disabled={busyOrderId === order.id}
                                  onClick={() => orderAction(order.id, "reject")}
                                  className="btn-danger px-4 py-2 text-xs"
                                >
                                  {tr("rejectOrder", lang)}
                                </button>
                              </>
                            )}
                            {order.status === "accepted" && (
                              <button
                                type="button"
                                disabled={busyOrderId === order.id}
                                onClick={() =>
                                  orderAction(order.id, "picked_up")
                                }
                                className="btn-primary px-4 py-2 text-xs"
                              >
                                Mark Picked Up
                              </button>
                            )}
                            {order.status === "picked_up" && (
                              <button
                                type="button"
                                disabled={busyOrderId === order.id}
                                onClick={() =>
                                  orderAction(order.id, "delivered")
                                }
                                className="btn-success px-4 py-2 text-xs"
                              >
                                Mark Delivered
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  )
                )}
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
