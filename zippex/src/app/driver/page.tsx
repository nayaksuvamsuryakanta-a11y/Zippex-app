"use client";

import { useCallback, useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { PaymentBadge } from "@/components/PaymentBadge";
import { OrderStatusBadge } from "@/components/StatusBadge";
import { useSse } from "@/hooks/useSse";
import { tr, useLang } from "@/lib/i18n";
import { formatDate, inr } from "@/lib/utils";

type DriverInfo = {
  id: string;
  name: string;
  mobile: string;
  vehicleNumber: string;
  isAvailable: boolean;
};

type DriverStats = {
  activeDeliveries: number;
  completedToday: number;
  totalCompleted: number;
  deliveryEarnings: number;
};

type DriverOrder = {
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
  createdAt: string;
  updatedAt: string;
  shop: {
    id: string;
    name: string;
    mobile: string;
    address: string;
    pinCode: string;
  };
  customerName: string | null;
  customerMobile: string;
  items: {
    id: string;
    nameSnapshot: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
};

type Tab = "available" | "active" | "completed";

export default function DriverDashboardPage() {
  const [lang] = useLang();
  const [tab, setTab] = useState<Tab>("available");
  const [driver, setDriver] = useState<DriverInfo | null | undefined>(undefined);
  const [stats, setStats] = useState<DriverStats | null>(null);
  const [available, setAvailable] = useState<DriverOrder[]>([]);
  const [active, setActive] = useState<DriverOrder[]>([]);
  const [completed, setCompleted] = useState<DriverOrder[]>([]);
  const [toggling, setToggling] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [meRes, ordRes] = await Promise.all([
      fetch("/api/driver/me"),
      fetch("/api/driver/orders"),
    ]);

    if (meRes.ok) {
      const me = await meRes.json();
      setDriver(me.driver ?? null);
      setStats(me.stats ?? null);
    } else if (meRes.status === 404) {
      setDriver(null);
    }

    if (ordRes.ok) {
      const o = await ordRes.json();
      setAvailable(o.available || []);
      setActive(o.active || []);
      setCompleted(o.completed || []);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useSse(
    driver?.id ? "drivers:pool" : null,
    (evt) => {
      const e = evt as { type?: string; order?: { shopName?: string } };
      if (e?.type === "order_available") {
        setToast(
          `New delivery available${
            e.order?.shopName ? ` from ${e.order.shopName}` : ""
          }!`
        );
        setTimeout(() => setToast(null), 5000);
      }
      loadAll();
    },
    7000
  );

  useSse(
    driver?.id ? `driver:${driver.id}` : null,
    () => {
      loadAll();
    },
    10000
  );

  async function toggleAvailability() {
    if (!driver) return;
    setToggling(true);
    setError(null);
    try {
      const res = await fetch("/api/driver/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable: !driver.isAvailable }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update availability.");
        return;
      }
      await loadAll();
    } finally {
      setToggling(false);
    }
  }

  async function claimOrder(orderId: string) {
    setBusyOrderId(orderId);
    setError(null);
    try {
      const res = await fetch(`/api/driver/orders/${orderId}/claim`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not claim delivery.");
        await loadAll();
        return;
      }
      setToast("Delivery claimed! Head to the shop for pickup.");
      setTimeout(() => setToast(null), 4000);
      setTab("active");
      await loadAll();
    } finally {
      setBusyOrderId(null);
    }
  }

  async function updateStatus(orderId: string, status: "picked_up" | "delivered") {
    setBusyOrderId(orderId);
    setError(null);
    try {
      const res = await fetch(`/api/driver/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update delivery status.");
        return;
      }
      if (status === "delivered") {
        setToast("Delivery marked as completed. Great job!");
        setTimeout(() => setToast(null), 4000);
      }
      await loadAll();
    } finally {
      setBusyOrderId(null);
    }
  }

  const listForTab =
    tab === "available" ? available : tab === "active" ? active : completed;

  return (
    <div className="min-h-screen">
      <Navbar role="driver" userLabel={driver?.name} />

      <main className="mx-auto max-w-5xl px-4 py-6">
        {toast && (
          <div className="mb-4 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900 shadow-sm">
            🛵 {toast}
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        {driver === undefined ? (
          <div className="h-48 animate-pulse rounded-2xl bg-white" />
        ) : driver === null ? (
          <div className="card p-10 text-center">
            <h1 className="text-xl font-bold text-slate-900">
              No driver profile linked
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Please contact the Zippex admin to register your driver profile.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Driver Header & Online/Offline Toggle */}
            <section className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black text-slate-900">
                    {driver.name}
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      driver.isAvailable
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-slate-100 text-slate-600"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        driver.isAvailable ? "bg-emerald-500" : "bg-slate-400"
                      }`}
                    />
                    {driver.isAvailable ? tr("online", lang) : tr("offline", lang)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  <span className="font-mono">{driver.mobile}</span> · Vehicle:{" "}
                  <span className="font-mono font-semibold">
                    {driver.vehicleNumber}
                  </span>
                </p>
              </div>
              <button
                type="button"
                disabled={toggling}
                onClick={toggleAvailability}
                className={driver.isAvailable ? "btn-secondary" : "btn-success"}
              >
                {toggling
                  ? "Updating..."
                  : driver.isAvailable
                  ? "Go Offline"
                  : "Go Online"}
              </button>
            </section>

            {/* Summary Cards */}
            {stats && (
              <section className="grid gap-4 sm:grid-cols-3">
                <div className="card p-4">
                  <p className="text-xs font-semibold text-slate-500">
                    Active Deliveries
                  </p>
                  <p className="mt-1 text-2xl font-black text-slate-900">
                    {stats.activeDeliveries}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {available.length} available to claim
                  </p>
                </div>
                <div className="card p-4">
                  <p className="text-xs font-semibold text-slate-500">
                    Completed Today
                  </p>
                  <p className="mt-1 text-2xl font-black text-slate-900">
                    {stats.completedToday}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {stats.totalCompleted} total delivered
                  </p>
                </div>
                <div className="card border-emerald-200 bg-emerald-50/70 p-4">
                  <p className="text-xs font-semibold text-emerald-800">
                    Delivery Earnings
                  </p>
                  <p className="mt-1 text-2xl font-black text-emerald-900">
                    {inr(stats.deliveryEarnings)}
                  </p>
                  <p className="mt-0.5 text-xs text-emerald-700">
                    Sum of delivery fees earned
                  </p>
                </div>
              </section>
            )}

            {/* Offline Notice */}
            {!driver.isAvailable && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                You are currently <strong>Offline</strong>. Go online to claim
                available orders.
              </div>
            )}

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
              <button
                type="button"
                onClick={() => setTab("available")}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  tab === "available"
                    ? "bg-brand-600 text-white"
                    : "bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {tr("availableOrders", lang)} ({available.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("active")}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  tab === "active"
                    ? "bg-brand-600 text-white"
                    : "bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {tr("activeDeliveries", lang)} ({active.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("completed")}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  tab === "completed"
                    ? "bg-brand-600 text-white"
                    : "bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {tr("completedHistory", lang)} ({completed.length})
              </button>
            </div>

            {/* Order Cards */}
            <section className="space-y-4">
              {listForTab.length === 0 ? (
                <div className="card p-12 text-center text-sm text-slate-500">
                  {tab === "available"
                    ? "No unassigned accepted orders right now. Live updates are active."
                    : tab === "active"
                    ? "You have no active deliveries. Claim one from Available Orders."
                    : "No completed deliveries yet."}
                </div>
              ) : (
                listForTab.map((order) => (
                  <div key={order.id} className="card p-5 space-y-3">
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
                          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 border border-amber-200">
                            Fee {inr(order.deliveryFee)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {tab === "completed"
                            ? `Updated ${formatDate(order.updatedAt)}`
                            : `Placed ${formatDate(order.createdAt)}`}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          {order.paymentType === "COD"
                            ? tr("collectCash", lang)
                            : order.paymentStatus === "paid"
                            ? "UPI Paid"
                            : "UPI (Verify)"}
                        </p>
                        <p className="text-xl font-black text-slate-900">
                          {order.paymentType === "COD"
                            ? inr(order.totalAmount)
                            : `${inr(order.totalAmount)}`}
                        </p>
                        {order.upiTxnRef && (
                          <p className="font-mono text-[10px] text-slate-500">
                            UTR: {order.upiTxnRef}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-3 rounded-xl bg-slate-50 p-3.5 text-sm sm:grid-cols-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Pickup Shop
                        </p>
                        <p className="font-bold text-slate-900">
                          {order.shop.name}{" "}
                          <span className="font-mono text-xs font-semibold text-slate-500">
                            ({order.shop.pinCode})
                          </span>
                        </p>
                        <p className="text-xs text-slate-600">
                          {order.shop.address}
                        </p>
                        <p className="font-mono text-xs text-slate-500">
                          {order.shop.mobile}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Deliver To
                        </p>
                        <p className="font-bold text-slate-900">
                          {order.customerName || "Customer"}{" "}
                          <span className="font-mono text-xs font-semibold text-slate-500">
                            ({order.customerMobile})
                          </span>
                        </p>
                        {(order.villageSahi || order.landmark) && (
                          <div className="my-1 flex flex-wrap gap-1.5 text-[11px] font-bold">
                            {order.villageSahi && (
                              <span className="rounded-full bg-brand-100 px-2 py-0.5 text-brand-800">
                                📍 {order.villageSahi}
                              </span>
                            )}
                            {order.landmark && (
                              <span className="rounded-full bg-white px-2 py-0.5 text-slate-700 border border-slate-200">
                                Near {order.landmark}
                              </span>
                            )}
                          </div>
                        )}
                        <p className="text-xs text-slate-600">
                          {order.deliveryAddress}
                        </p>
                      </div>
                    </div>

                    <ul className="flex flex-wrap gap-1.5">
                      {order.items.map((it) => (
                        <li
                          key={it.id}
                          className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800"
                        >
                          {it.nameSnapshot} × {it.quantity}
                        </li>
                      ))}
                    </ul>

                    {tab === "available" && (
                      <div className="border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          disabled={
                            busyOrderId === order.id || !driver.isAvailable
                          }
                          onClick={() => claimOrder(order.id)}
                          className="btn-primary w-full sm:w-auto"
                        >
                          {busyOrderId === order.id
                            ? "Claiming..."
                            : tr("claimDelivery", lang)}
                        </button>
                      </div>
                    )}

                    {tab === "active" && (
                      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                        {order.status === "accepted" && (
                          <button
                            type="button"
                            disabled={busyOrderId === order.id}
                            onClick={() => updateStatus(order.id, "picked_up")}
                            className="btn-primary"
                          >
                            {busyOrderId === order.id
                              ? "Updating..."
                              : tr("markPickedUp", lang)}
                          </button>
                        )}
                        {order.status === "picked_up" && (
                          <button
                            type="button"
                            disabled={busyOrderId === order.id}
                            onClick={() => updateStatus(order.id, "delivered")}
                            className="btn-success"
                          >
                            {busyOrderId === order.id
                              ? "Updating..."
                              : tr("markDelivered", lang)}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
