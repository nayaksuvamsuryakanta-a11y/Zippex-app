"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { CustomerNav } from "@/components/CustomerNav";
import { OrderTimeline } from "@/components/OrderTimeline";
import { PaymentBadge } from "@/components/PaymentBadge";
import { OrderStatusBadge } from "@/components/StatusBadge";
import { useSse } from "@/hooks/useSse";
import { tr, useLang } from "@/lib/i18n";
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
  villageSahi: string | null;
  landmark: string | null;
  paymentType: string;
  paymentStatus: string;
  upiTxnRef: string | null;
  upiIntentUrl: string | null;
  upiQrDataUrl: string | null;
  upiVpaId: string | null;
  upiPayeeName: string | null;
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
  const [lang] = useLang();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [utrInput, setUtrInput] = useState("");
  const [confirmingUpi, setConfirmingUpi] = useState(false);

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
      if (data.upiTxnRef && !utrInput) setUtrInput(data.upiTxnRef);
      setError(null);
    } finally {
      setLoading(false);
    }
  }, [orderId, utrInput]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useSse(
    orderId ? `order:${orderId}` : null,
    () => {
      loadOrder();
    },
    5000
  );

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

  async function handleConfirmUpi(e?: React.FormEvent, devQuick = false) {
    if (e) e.preventDefault();
    if (!order) return;
    setConfirmingUpi(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/customer/orders/${order.id}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          upiTxnRef: utrInput.trim() || undefined,
          confirmPaid: devQuick || true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit UPI payment.");
        return;
      }
      setNotice(data.message || "Payment updated.");
      await loadOrder();
    } finally {
      setConfirmingUpi(false);
    }
  }

  const canCancel = order && ["placed", "accepted"].includes(order.status);
  const showUpiPayBox =
    order &&
    order.paymentType === "UPI" &&
    !["cancelled", "rejected"].includes(order.status);

  return (
    <div className="min-h-screen">
      <CustomerNav />

      <main className="mx-auto max-w-3xl px-4 py-6">
        <Link
          href="/customer/orders"
          className="text-xs font-semibold text-slate-600 hover:text-brand-600"
        >
          ← {tr("orders", lang)}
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
                <div className="flex flex-wrap items-center gap-2">
                  <OrderStatusBadge status={order.status} />
                  <PaymentBadge
                    paymentType={order.paymentType}
                    paymentStatus={order.paymentStatus}
                  />
                  {canCancel && (
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={cancelling}
                      className="btn-danger px-3 py-1.5 text-xs"
                    >
                      {cancelling ? "..." : tr("cancelOrder", lang)}
                    </button>
                  )}
                </div>
              </div>

              {notice && (
                <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                  {notice}
                </div>
              )}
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

            {/* UPI QR & Confirmation Box */}
            {showUpiPayBox && (
              <section className="card border-indigo-200 bg-indigo-50/40 p-5">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                  {order.upiQrDataUrl && (
                    <div className="shrink-0 self-center rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
                      <img
                        src={order.upiQrDataUrl}
                        alt="UPI Payment QR"
                        className="h-44 w-44"
                      />
                    </div>
                  )}
                  <div className="flex-1 space-y-2.5">
                    <h2 className="text-base font-bold text-slate-900">
                      {tr("upiLabel", lang)} — {inr(order.totalAmount)}
                    </h2>
                    <p className="text-xs text-slate-600">
                      Payee:{" "}
                      <strong>{order.upiPayeeName || "Zippex Aul"}</strong> ·
                      UPI ID:{" "}
                      <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-indigo-800">
                        {order.upiVpaId || "zippex.aul@upi"}
                      </code>
                    </p>
                    {order.upiIntentUrl && (
                      <a
                        href={order.upiIntentUrl}
                        className="btn-primary inline-flex px-4 py-2 text-xs"
                      >
                        📱 Open UPI App (PhonePe / GPay / Paytm)
                      </a>
                    )}

                    {order.paymentStatus === "paid" ? (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                        Payment confirmed ✓
                        {order.upiTxnRef && (
                          <span className="ml-2 font-mono">
                            UTR: {order.upiTxnRef}
                          </span>
                        )}
                      </div>
                    ) : (
                      <form
                        onSubmit={(e) => handleConfirmUpi(e, false)}
                        className="flex flex-col gap-2 pt-1 sm:flex-row"
                      >
                        <input
                          value={utrInput}
                          onChange={(e) => setUtrInput(e.target.value)}
                          placeholder="Enter 12-digit UTR / Ref ID"
                          className="input flex-1 bg-white font-mono text-xs"
                        />
                        <button
                          type="submit"
                          disabled={confirmingUpi}
                          className="btn-success whitespace-nowrap px-4 py-2 text-xs"
                        >
                          {confirmingUpi ? "Saving..." : "Confirm Paid via UPI"}
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              </section>
            )}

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
                {tr("deliveryAddress", lang)}
              </h2>
              {(order.villageSahi || order.landmark) && (
                <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                  {order.villageSahi && (
                    <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-800">
                      📍 {order.villageSahi}
                    </span>
                  )}
                  {order.landmark && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
                      Near {order.landmark}
                    </span>
                  )}
                </div>
              )}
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
