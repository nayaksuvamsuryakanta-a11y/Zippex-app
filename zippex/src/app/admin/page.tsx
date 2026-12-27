"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminPinCodes, type AdminPinCode } from "@/components/AdminPinCodes";
import { AdminReports } from "@/components/AdminReports";
import { Navbar } from "@/components/Navbar";
import { PaymentBadge } from "@/components/PaymentBadge";
import {
  OpenClosedBadge,
  OrderStatusBadge,
  ShopStatusBadge,
} from "@/components/StatusBadge";
import { useSse } from "@/hooks/useSse";
import { tr, useLang } from "@/lib/i18n";
import { formatDate, inr } from "@/lib/utils";

type AdminShop = {
  id: string;
  name: string;
  mobile: string;
  address: string;
  pinCode: string;
  fssaiNumber: string;
  status: string;
  isOpen: boolean;
  ownerName: string | null;
  ownerMobile: string;
  itemCount: number;
};

type AdminOrder = {
  id: string;
  orderNumber: string;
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
  shop: { id: string; name: string; pinCode: string; mobile: string };
  customer: { id: string; name: string | null; mobile: string };
  driver: { id: string; name: string; mobile: string; vehicleNumber: string } | null;
  items: { id: string; nameSnapshot: string; quantity: number; lineTotal: number }[];
};

type AdminCustomer = {
  id: string;
  name: string | null;
  mobile: string;
  activePinCode: string | null;
  deliveryAddress: string | null;
  orderCount: number;
  deliveredSpend: number;
};

type AdminDriver = {
  id: string;
  name: string;
  mobile: string;
  vehicleNumber: string;
  isAvailable: boolean;
  totalDeliveries: number;
  activeOrders: number;
};

type Tab = "shops" | "orders" | "pincodes" | "users" | "reports" | "settings";

export default function AdminDashboardPage() {
  const [lang] = useLang();
  const [tab, setTab] = useState<Tab>("shops");
  const [shops, setShops] = useState<AdminShop[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [pincodes, setPincodes] = useState<AdminPinCode[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [drivers, setDrivers] = useState<AdminDriver[]>([]);
  const [commissionPct, setCommissionPct] = useState("10");
  const [deliveryFee, setDeliveryFee] = useState("25");
  const [upiVpaId, setUpiVpaId] = useState("zippex.aul@upi");
  const [upiPayeeName, setUpiPayeeName] = useState("Zippex Aul");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [sRes, oRes, pRes, cRes, dRes, setRes] = await Promise.all([
      fetch("/api/admin/shops"),
      fetch("/api/admin/orders"),
      fetch("/api/admin/pincodes"),
      fetch("/api/admin/customers"),
      fetch("/api/admin/drivers"),
      fetch("/api/admin/settings"),
    ]);

    if (sRes.ok) setShops((await sRes.json()).shops || []);
    if (oRes.ok) setOrders((await oRes.json()).orders || []);
    if (pRes.ok) setPincodes((await pRes.json()).pincodes || []);
    if (cRes.ok) setCustomers((await cRes.json()).customers || []);
    if (dRes.ok) setDrivers((await dRes.json()).drivers || []);
    if (setRes.ok) {
      const s = (await setRes.json()).settings;
      if (s) {
        setCommissionPct(String(s.commissionPct));
        setDeliveryFee(String(s.defaultDeliveryFee));
        if (s.upiVpaId) setUpiVpaId(s.upiVpaId);
        if (s.upiPayeeName) setUpiPayeeName(s.upiPayeeName);
      }
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useSse(
    "admin:orders",
    () => {
      loadAll();
    },
    10000
  );

  async function updateShopStatus(
    shopId: string,
    status: "approved" | "rejected" | "blocked"
  ) {
    setBusyId(shopId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/shops/${shopId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update shop.");
        return;
      }
      setNotice(`Shop status updated to ${status}.`);
      await loadAll();
    } finally {
      setBusyId(null);
    }
  }

  async function cancelOrder(orderId: string) {
    if (!confirm("Cancel this order on behalf of Admin?")) return;
    setBusyId(orderId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/cancel`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not cancel order.");
        return;
      }
      setNotice("Order cancelled.");
      await loadAll();
    } finally {
      setBusyId(null);
    }
  }

  async function updatePaymentStatus(
    orderId: string,
    paymentStatus: "paid" | "failed" | "cod_collected"
  ) {
    setBusyId(orderId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/payment`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update payment status.");
        return;
      }
      setNotice(`Payment marked as ${paymentStatus}.`);
      await loadAll();
    } finally {
      setBusyId(null);
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusyId("settings");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commissionPct: Number(commissionPct),
          defaultDeliveryFee: Number(deliveryFee),
          upiVpaId: upiVpaId.trim(),
          upiPayeeName: upiPayeeName.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save settings.");
        return;
      }
      setNotice("Platform settings updated.");
    } finally {
      setBusyId(null);
    }
  }

  const pendingShopsCount = shops.filter((s) => s.status === "pending").length;
  const activeOrdersCount = orders.filter((o) =>
    ["placed", "accepted", "picked_up"].includes(o.status)
  ).length;
  const filteredOrders =
    statusFilter === "all"
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  const tabs: { id: Tab; label: string }[] = [
    { id: "shops", label: `${tr("shops", lang)} (${shops.length})` },
    { id: "orders", label: `${tr("orders", lang)} (${orders.length})` },
    { id: "pincodes", label: `${tr("pinCodes", lang)} (${pincodes.length})` },
    { id: "users", label: tr("customersDrivers", lang) },
    { id: "reports", label: tr("salesReports", lang) },
    { id: "settings", label: tr("settings", lang) },
  ];

  return (
    <div className="min-h-screen">
      <Navbar role="admin" userLabel="Platform Admin" />

      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-purple-600">
              {tr("adminCenter", lang)}
            </p>
            <h1 className="text-2xl font-black text-slate-900">
              Zippex Operations
            </h1>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-amber-800">
              {pendingShopsCount} pending shop{pendingShopsCount === 1 ? "" : "s"}
            </span>
            <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-sky-800">
              {activeOrdersCount} active order{activeOrdersCount === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        {notice && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
            {notice}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="mt-5 flex gap-2 overflow-x-auto border-b border-slate-200 pb-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setError(null);
                setNotice(null);
              }}
              className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                tab === t.id
                  ? "bg-brand-600 text-white"
                  : "bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <section className="mt-5">
          {tab === "shops" && (
            <div className="card overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Shop</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">PIN</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {shops.map((shop) => (
                    <tr key={shop.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{shop.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {shop.fssaiNumber}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-slate-800">
                          {shop.ownerName || "Owner"}
                        </p>
                        <p className="font-mono text-xs text-slate-500">
                          {shop.ownerMobile}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-700">
                        {shop.pinCode}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {shop.itemCount}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ShopStatusBadge status={shop.status} />
                          {shop.status === "approved" && (
                            <OpenClosedBadge isOpen={shop.isOpen} />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {shop.status !== "approved" && (
                            <button
                              type="button"
                              disabled={busyId === shop.id}
                              onClick={() => updateShopStatus(shop.id, "approved")}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                            >
                              Approve
                            </button>
                          )}
                          {shop.status !== "rejected" && (
                            <button
                              type="button"
                              disabled={busyId === shop.id}
                              onClick={() => updateShopStatus(shop.id, "rejected")}
                              className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                            >
                              Reject
                            </button>
                          )}
                          {shop.status !== "blocked" && (
                            <button
                              type="button"
                              disabled={busyId === shop.id}
                              onClick={() => updateShopStatus(shop.id, "blocked")}
                              className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                            >
                              Block
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "orders" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {[
                  "all",
                  "placed",
                  "accepted",
                  "picked_up",
                  "delivered",
                  "rejected",
                  "cancelled",
                ].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatusFilter(s)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition ${
                      statusFilter === s
                        ? "border-brand-600 bg-brand-600 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-brand-300"
                    }`}
                  >
                    {s.replace("_", " ")}
                  </button>
                ))}
              </div>

              {filteredOrders.length === 0 ? (
                <div className="card p-10 text-center text-sm text-slate-500">
                  No orders found for this filter.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredOrders.map((order) => {
                    const canCancel = [
                      "placed",
                      "accepted",
                      "picked_up",
                    ].includes(order.status);
                    return (
                      <div key={order.id} className="card p-4">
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
                              {order.upiTxnRef && (
                                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                                  UTR: {order.upiTxnRef}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-sm font-bold text-slate-900">
                              {order.shop.name} ({order.shop.pinCode}) →{" "}
                              {order.customer.name || order.customer.mobile}
                            </p>
                            <p className="text-xs text-slate-500">
                              {formatDate(order.createdAt)} ·{" "}
                              {order.deliveryAddress}
                            </p>
                            {order.driver && (
                              <p className="mt-0.5 text-xs font-medium text-indigo-700">
                                Driver: {order.driver.name} (
                                {order.driver.vehicleNumber})
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <div className="text-right">
                              <p className="text-base font-black text-slate-900">
                                {inr(order.totalAmount)}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                Sub {inr(order.subtotal)} · Fee{" "}
                                {inr(order.deliveryFee)} · Comm{" "}
                                {inr(order.commissionAmount)}
                              </p>
                            </div>
                            <div className="flex flex-wrap justify-end gap-1.5">
                              {order.paymentType === "UPI" &&
                                order.paymentStatus === "pending" && (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busyId === order.id}
                                      onClick={() =>
                                        updatePaymentStatus(order.id, "paid")
                                      }
                                      className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                                    >
                                      Mark UPI Paid
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busyId === order.id}
                                      onClick={() =>
                                        updatePaymentStatus(order.id, "failed")
                                      }
                                      className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                                    >
                                      Failed
                                    </button>
                                  </>
                                )}
                              {canCancel && (
                                <button
                                  type="button"
                                  disabled={busyId === order.id}
                                  onClick={() => cancelOrder(order.id)}
                                  className="btn-danger px-3 py-1.5 text-xs"
                                >
                                  Cancel Order
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                        <ul className="mt-2.5 flex flex-wrap gap-1.5">
                          {order.items.map((it) => (
                            <li
                              key={it.id}
                              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                            >
                              {it.nameSnapshot} × {it.quantity}
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === "pincodes" && (
            <AdminPinCodes pincodes={pincodes} onChanged={loadAll} />
          )}

          {tab === "users" && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="card overflow-x-auto">
                <div className="border-b border-slate-100 px-4 py-3">
                  <h2 className="text-base font-bold text-slate-900">
                    Customers ({customers.length})
                  </h2>
                </div>
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Customer</th>
                      <th className="px-4 py-2.5">PIN</th>
                      <th className="px-4 py-2.5 text-right">Orders</th>
                      <th className="px-4 py-2.5 text-right">Spend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customers.map((c) => (
                      <tr key={c.id}>
                        <td className="px-4 py-2.5">
                          <p className="font-semibold text-slate-900">
                            {c.name || "Customer"}
                          </p>
                          <p className="font-mono text-xs text-slate-500">
                            {c.mobile}
                          </p>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-slate-600">
                          {c.activePinCode || "—"}
                        </td>
                        <td className="px-4 py-2.5 text-right text-slate-700">
                          {c.orderCount}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-slate-900">
                          {inr(c.deliveredSpend)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="card overflow-x-auto">
                <div className="border-b border-slate-100 px-4 py-3">
                  <h2 className="text-base font-bold text-slate-900">
                    Drivers ({drivers.length})
                  </h2>
                </div>
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Driver</th>
                      <th className="px-4 py-2.5">Vehicle</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Trips</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {drivers.map((d) => (
                      <tr key={d.id}>
                        <td className="px-4 py-2.5">
                          <p className="font-semibold text-slate-900">
                            {d.name}
                          </p>
                          <p className="font-mono text-xs text-slate-500">
                            {d.mobile}
                          </p>
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-slate-600">
                          {d.vehicleNumber}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                              d.isAvailable
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : "border-amber-200 bg-amber-50 text-amber-800"
                            }`}
                          >
                            {d.isAvailable ? "Available" : "Busy"}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right text-xs text-slate-700">
                          {d.totalDeliveries} done · {d.activeOrders} active
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "reports" && <AdminReports />}

          {tab === "settings" && (
            <form
              onSubmit={saveSettings}
              className="mx-auto max-w-md card space-y-4 p-6"
            >
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Platform Settings
                </h2>
                <p className="text-xs text-slate-500">
                  Applied to all newly placed orders.
                </p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Commission Percentage (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={commissionPct}
                  onChange={(e) => setCommissionPct(e.target.value)}
                  required
                  className="input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Default Delivery Charge (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(e.target.value)}
                  required
                  className="input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  UPI VPA ID
                </label>
                <input
                  value={upiVpaId}
                  onChange={(e) => setUpiVpaId(e.target.value)}
                  placeholder="zippex.aul@upi"
                  required
                  className="input font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  UPI Payee Name
                </label>
                <input
                  value={upiPayeeName}
                  onChange={(e) => setUpiPayeeName(e.target.value)}
                  placeholder="Zippex Aul"
                  required
                  className="input"
                />
              </div>
              <button
                type="submit"
                disabled={busyId === "settings"}
                className="btn-primary w-full"
              >
                {busyId === "settings" ? "Saving..." : "Save Settings"}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
