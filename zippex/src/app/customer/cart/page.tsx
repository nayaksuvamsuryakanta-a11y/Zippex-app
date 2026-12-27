"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CustomerNav } from "@/components/CustomerNav";
import {
  AUL_DEFAULTS,
  AUL_LANDMARKS,
  AUL_PIN_CODE,
  AUL_VILLAGES_SAHIS,
  formatAulAddress,
} from "@/lib/aulLocations";
import {
  clearCart,
  getCartSubtotal,
  loadCart,
  saveCart,
  type CartState,
} from "@/lib/cart";
import { tr, useLang } from "@/lib/i18n";
import { inr } from "@/lib/utils";

export default function CartPage() {
  const router = useRouter();
  const [lang] = useLang();
  const [cart, setCart] = useState<CartState | null>(null);
  const [pinCode, setPinCode] = useState(AUL_PIN_CODE);
  const [villageSahi, setVillageSahi] = useState<string>("Balisahi");
  const [landmark, setLandmark] = useState<string>("Aul Bus Stand");
  const [houseWard, setHouseWard] = useState("");
  const [freeTextAddress, setFreeTextAddress] = useState("");
  const [block, setBlock] = useState(AUL_DEFAULTS.block);
  const [district, setDistrict] = useState(AUL_DEFAULTS.district);
  const [stateName, setStateName] = useState(AUL_DEFAULTS.state);
  const [paymentType, setPaymentType] = useState<"COD" | "UPI">("COD");
  const [upiTxnRef, setUpiTxnRef] = useState("");
  const [checkoutInfo, setCheckoutInfo] = useState<{
    deliveryFee: number;
    upiVpaId: string;
    upiPayeeName: string;
    devMode: boolean;
  } | null>(null);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCart(loadCart());
    Promise.all([
      fetch("/api/auth/me").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/customer/checkout-info").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([me, info]) => {
        if (info) setCheckoutInfo(info);
        if (me?.activePinCode) {
          setPinCode(me.activePinCode);
          if (me.activePinCode === "754213") setBlock("Pattamundai");
          else if (me.activePinCode === "754211") setBlock("Kendrapara");
          else setBlock("Aul");
        }
        if (me?.villageSahi) setVillageSahi(me.villageSahi);
        if (me?.landmark) setLandmark(me.landmark);
        if (me?.deliveryAddress) setFreeTextAddress(me.deliveryAddress);
      })
      .catch(() => {});
  }, []);

  const isAulPin = pinCode.trim() === AUL_PIN_CODE;

  function updateQty(menuItemId: string, delta: number) {
    if (!cart) return;
    const items = cart.items
      .map((i) =>
        i.menuItemId === menuItemId
          ? { ...i, quantity: Math.min(99, i.quantity + delta) }
          : i
      )
      .filter((i) => i.quantity > 0);
    const next = items.length > 0 ? { ...cart, items } : null;
    saveCart(next);
    setCart(next);
  }

  function handleClear() {
    clearCart();
    setCart(null);
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!cart) return;
    setError(null);

    if (!/^\d{6}$/.test(pinCode.trim())) {
      setError("Please enter a valid 6-digit PIN code.");
      return;
    }

    let deliveryAddress = "";
    let payloadVillage = "";
    let payloadLandmark = "";

    if (isAulPin) {
      if (!villageSahi.trim()) {
        setError("Please select your Village / Sahi.");
        return;
      }
      payloadVillage = villageSahi.trim();
      payloadLandmark = landmark.trim();
      deliveryAddress = formatAulAddress({
        houseWard,
        villageSahi: payloadVillage,
        landmark: payloadLandmark,
        block,
        district,
        state: stateName,
        pinCode,
      });
    } else {
      if (!freeTextAddress.trim()) {
        setError("Please enter your delivery address.");
        return;
      }
      deliveryAddress = freeTextAddress.trim();
    }

    setPlacing(true);
    try {
      const res = await fetch("/api/customer/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopId: cart.shopId,
          deliveryAddress,
          villageSahi: payloadVillage || undefined,
          landmark: payloadLandmark || undefined,
          paymentType,
          upiTxnRef: paymentType === "UPI" ? upiTxnRef.trim() || undefined : undefined,
          items: cart.items.map((i) => ({
            menuItemId: i.menuItemId,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not place order.");
        return;
      }
      clearCart();
      setCart(null);
      router.push(`/customer/orders/${data.order.id}`);
    } catch {
      setError("Network error while placing order.");
    } finally {
      setPlacing(false);
    }
  }

  const subtotal = getCartSubtotal(cart);
  const deliveryFee = checkoutInfo?.deliveryFee ?? 25;
  const estTotal = subtotal + deliveryFee;

  return (
    <div className="min-h-screen">
      <CustomerNav />

      <main className="mx-auto max-w-4xl px-4 py-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black text-slate-900">
            {tr("yourCart", lang)}
          </h1>
          {cart && (
            <button
              type="button"
              onClick={handleClear}
              className="text-xs font-semibold text-rose-600 hover:underline"
            >
              Clear cart
            </button>
          )}
        </div>

        {!cart || cart.items.length === 0 ? (
          <div className="mt-6 card p-12 text-center">
            <p className="text-4xl">🛒</p>
            <h2 className="mt-3 text-lg font-bold text-slate-900">
              Your cart is empty
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Add groceries, ପରିବା, or daily essentials from an open shop in
              Aul / Kendrapara.
            </p>
            <Link href="/customer" className="btn-primary mt-5">
              {tr("shops", lang)} →
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            <div className="space-y-3 lg:col-span-3">
              <div className="card p-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      Ordering from
                    </p>
                    <Link
                      href={`/customer/shops/${cart.shopId}`}
                      className="text-base font-bold text-brand-700 hover:underline"
                    >
                      {cart.shopName}
                    </Link>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                    Single-shop cart
                  </span>
                </div>

                <ul className="divide-y divide-slate-100">
                  {cart.items.map((item) => (
                    <li
                      key={item.menuItemId}
                      className="flex items-center gap-3 py-3"
                    >
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xl">
                            📦
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {inr(item.price)} each
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-300">
                          <button
                            type="button"
                            onClick={() => updateQty(item.menuItemId, -1)}
                            className="px-2.5 py-1 text-sm font-bold text-slate-700 hover:bg-slate-100"
                          >
                            −
                          </button>
                          <span className="px-2 text-xs font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.menuItemId, 1)}
                            className="px-2.5 py-1 text-sm font-bold text-slate-700 hover:bg-slate-100"
                          >
                            +
                          </button>
                        </div>
                        <span className="w-16 text-right text-sm font-bold text-slate-900">
                          {inr(item.price * item.quantity)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <form onSubmit={handleCheckout} className="space-y-4 lg:col-span-2">
              <div className="card space-y-3.5 p-5">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {tr("deliveryAddress", lang)}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {isAulPin
                      ? "Structured Aul Block (754219) location selector"
                      : `Standard address for PIN ${pinCode}`}
                  </p>
                </div>

                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    {error}
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    PIN Code
                  </label>
                  <input
                    inputMode="numeric"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => {
                      const nextPin = e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 6);
                      setPinCode(nextPin);
                      if (nextPin === AUL_PIN_CODE) setBlock("Aul");
                      else if (nextPin === "754213") setBlock("Pattamundai");
                      else if (nextPin === "754211") setBlock("Kendrapara");
                    }}
                    placeholder="754219"
                    required
                    className="input font-mono font-semibold"
                  />
                </div>

                {isAulPin ? (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {tr("villageSahi", lang)}
                      </label>
                      <select
                        value={villageSahi}
                        onChange={(e) => setVillageSahi(e.target.value)}
                        required
                        className="input"
                      >
                        {AUL_VILLAGES_SAHIS.map((v) => (
                          <option key={v} value={v}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {tr("landmark", lang)}
                      </label>
                      <input
                        list="aul-landmarks"
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder="Select or type landmark"
                        className="input"
                      />
                      <datalist id="aul-landmarks">
                        {AUL_LANDMARKS.map((lm) => (
                          <option key={lm} value={lm} />
                        ))}
                      </datalist>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {tr("houseWard", lang)}
                      </label>
                      <input
                        value={houseWard}
                        onChange={(e) => setHouseWard(e.target.value)}
                        placeholder="Ward 4, Near School Lane"
                        className="input"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-600">
                      <div>
                        <span className="block text-slate-400">Block</span>
                        <span className="font-bold text-slate-800">{block}</span>
                      </div>
                      <div>
                        <span className="block text-slate-400">District</span>
                        <span className="font-bold text-slate-800">
                          {district}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-400">State</span>
                        <span className="font-bold text-slate-800">
                          {stateName}
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Full Delivery Address
                    </label>
                    <textarea
                      rows={3}
                      value={freeTextAddress}
                      onChange={(e) => setFreeTextAddress(e.target.value)}
                      placeholder="House/Ward, Street, Landmark, Town, Odisha"
                      required
                      className="input"
                    />
                  </div>
                )}

                {/* Payment Method */}
                <div className="space-y-2 border-t border-slate-100 pt-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {tr("paymentMethod", lang)}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <label
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2.5 text-xs font-semibold transition ${
                        paymentType === "COD"
                          ? "border-brand-600 bg-brand-50 text-brand-800"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentType"
                        value="COD"
                        checked={paymentType === "COD"}
                        onChange={() => setPaymentType("COD")}
                        className="accent-brand-600"
                      />
                      <span>💵 {tr("codLabel", lang)}</span>
                    </label>
                    <label
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2.5 text-xs font-semibold transition ${
                        paymentType === "UPI"
                          ? "border-brand-600 bg-brand-50 text-brand-800"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentType"
                        value="UPI"
                        checked={paymentType === "UPI"}
                        onChange={() => setPaymentType("UPI")}
                        className="accent-brand-600"
                      />
                      <span>📱 {tr("upiLabel", lang)}</span>
                    </label>
                  </div>

                  {paymentType === "UPI" && (
                    <div className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-900">
                      <p className="font-bold">
                        Pay to:{" "}
                        <span className="font-mono">
                          {checkoutInfo?.upiVpaId || "zippex.aul@upi"}
                        </span>
                      </p>
                      <p className="text-indigo-800">
                        You&apos;ll get a scannable UPI QR code &amp; app intent
                        link on the next screen. You can also enter your UTR
                        now if already paid.
                      </p>
                      <input
                        value={upiTxnRef}
                        onChange={(e) => setUpiTxnRef(e.target.value)}
                        placeholder="Optional UTR / Txn Ref (e.g. 436123456789)"
                        className="input bg-white text-xs font-mono"
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-1.5 border-t border-slate-100 pt-3 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Item subtotal</span>
                    <span className="font-semibold text-slate-900">
                      {inr(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Delivery fee</span>
                    <span className="font-semibold text-slate-900">
                      {inr(deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-black text-slate-900">
                    <span>Total</span>
                    <span>{inr(estTotal)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={placing}
                  className="btn-primary w-full py-3"
                >
                  {placing
                    ? "Placing order..."
                    : paymentType === "UPI"
                    ? tr("placeUpiOrder", lang)
                    : tr("placeCodOrder", lang)}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
