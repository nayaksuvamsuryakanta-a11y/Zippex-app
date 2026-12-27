"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CustomerNav } from "@/components/CustomerNav";
import { OpenClosedBadge } from "@/components/StatusBadge";
import { getCartCount, getCartSubtotal, loadCart, type CartState } from "@/lib/cart";
import { tr, useLang } from "@/lib/i18n";
import { inr } from "@/lib/utils";

type PinOption = { id: string; code: string; city: string; isActive: boolean };
type ShopSummary = {
  id: string;
  name: string;
  address: string;
  imageUrl: string | null;
  isOpen: boolean;
  itemCount: number;
};

export default function CustomerHomePage() {
  const [lang] = useLang();
  const [userName, setUserName] = useState<string>("");
  const [activePin, setActivePin] = useState<string>("");
  const [pinInput, setPinInput] = useState<string>("");
  const [pinOptions, setPinOptions] = useState<PinOption[]>([]);
  const [shops, setShops] = useState<ShopSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingPin, setSavingPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinNotice, setPinNotice] = useState<string | null>(null);
  const [shopLoadError, setShopLoadError] = useState<string | null>(null);
  const [cart, setCart] = useState<CartState | null>(null);

  const loadShops = useCallback(async (pin: string) => {
    if (!pin) {
      setShops([]);
      setShopLoadError(null);
      return;
    }
    setShopLoadError(null);
    try {
      const res = await fetch(
        `/api/customer/shops?pinCode=${encodeURIComponent(pin)}`
      );
      let data: { shops?: ShopSummary[]; error?: string } = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }
      if (!res.ok) {
        setShops([]);
        setShopLoadError(
          data.error || "Could not load shops. Please try again."
        );
        return;
      }
      setShops(Array.isArray(data.shops) ? data.shops : []);
    } catch {
      setShops([]);
      setShopLoadError(
        "We could not reach Zippex. Check your connection and try again."
      );
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      try {
        const [meRes, pinsRes] = await Promise.all([
          fetch("/api/auth/me").catch(() => null),
          fetch("/api/customer/pincode").catch(() => null),
        ]);
        let me: { name?: string; mobile?: string; activePinCode?: string } | null =
          null;
        let pinsData: { pincodes?: PinOption[] } = { pincodes: [] };
        try {
          me = meRes?.ok ? await meRes.json() : null;
        } catch {
          me = null;
        }
        try {
          pinsData =
            pinsRes?.ok ? await pinsRes.json() : { pincodes: [] };
        } catch {
          pinsData = { pincodes: [] };
        }
        if (!active) return;

        setUserName(me?.name || me?.mobile || "");
        setPinOptions(pinsData.pincodes || []);
        const initialPin =
          me?.activePinCode || pinsData.pincodes?.[0]?.code || "";
        setActivePin(initialPin);
        setPinInput(initialPin);
        if (initialPin) await loadShops(initialPin);
      } catch {
        if (active) {
          setPinOptions([]);
          setShops([]);
          setShopLoadError(
            "We could not reach Zippex. Check your connection and try again."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    init();

    const syncCart = () => setCart(loadCart());
    syncCart();
    window.addEventListener("zippex-cart-change", syncCart);
    return () => {
      active = false;
      window.removeEventListener("zippex-cart-change", syncCart);
    };
  }, [loadShops]);

  async function applyPin(code: string) {
    const clean = code.trim();
    setPinError(null);
    setPinNotice(null);
    if (!/^\d{6}$/.test(clean)) {
      setPinError("Enter a valid 6-digit PIN code.");
      return;
    }
    setSavingPin(true);
    try {
      const res = await fetch("/api/customer/pincode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinCode: clean }),
      });
      let data: { error?: string } = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }
      if (!res.ok) {
        setPinError(
          data.error ||
            "Could not switch PIN code. Please try again."
        );
        return;
      }
      setActivePin(clean);
      setPinInput(clean);
      setPinNotice(`Showing shops delivering to PIN ${clean}.`);
      await loadShops(clean);
    } catch {
      setPinError(
        "We could not reach Zippex. Check your connection and try again."
      );
    } finally {
      setSavingPin(false);
    }
  }

  const cartCount = getCartCount(cart);
  const cartSubtotal = getCartSubtotal(cart);

  return (
    <div className="min-h-screen pb-24">
      <CustomerNav userLabel={userName} />

      <main className="mx-auto max-w-6xl px-4 py-6">
        {/* PIN Code Selector */}
        <section className="card p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
                {tr("deliveryLocation", lang)}
              </p>
              <h1 className="mt-1 text-2xl font-black text-slate-900">
                {activePin
                  ? `Shops in PIN ${activePin}`
                  : "Enter your PIN code"}
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">
                Only admin-approved shops serving your PIN code appear here.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                applyPin(pinInput);
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={pinInput}
                onChange={(e) =>
                  setPinInput(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="754219"
                className="input w-36 font-mono font-semibold"
              />
              <button
                type="submit"
                disabled={savingPin}
                className="btn-primary whitespace-nowrap"
              >
                {savingPin ? "..." : tr("changePin", lang)}
              </button>
            </form>
          </div>

          {pinOptions.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">
                {tr("availablePins", lang)}
              </span>
              {pinOptions.map((pin) => (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => applyPin(pin.code)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                    activePin === pin.code
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-brand-300"
                  }`}
                >
                  {pin.code} · {pin.city}
                </button>
              ))}
            </div>
          )}

          {pinError && (
            <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {pinError}
            </p>
          )}
          {pinNotice && (
            <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
              {pinNotice}
            </p>
          )}
          {shopLoadError && (
            <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {shopLoadError}
            </p>
          )}
        </section>

        {/* Shop List */}
        <section className="mt-6">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : shops.length === 0 ? (
            <div className="card flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
                🏪
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                {tr("noShopsTitle", lang)} {activePin || "—"}
              </h2>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                We don&apos;t have any approved shops delivering to this PIN
                code right now. Try switching to another serviceable PIN code
                such as <span className="font-mono font-semibold">754219</span>{" "}
                (Aul) or <span className="font-mono font-semibold">754213</span>{" "}
                (Pattamundai).
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {shops.map((shop) => (
                <Link
                  key={shop.id}
                  href={`/customer/shops/${shop.id}`}
                  className="card group overflow-hidden transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md"
                >
                  <div className="relative h-44 w-full overflow-hidden bg-slate-200">
                    {shop.imageUrl ? (
                      <img
                        src={shop.imageUrl}
                        alt={shop.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-4xl">
                        🛒
                      </div>
                    )}
                    <div className="absolute right-3 top-3">
                      <OpenClosedBadge isOpen={shop.isOpen} />
                    </div>
                  </div>
                  <div className="p-4">
                    <h2 className="text-lg font-bold text-slate-900 group-hover:text-brand-700">
                      {shop.name}
                    </h2>
                    <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                      {shop.address}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-600">
                        {shop.itemCount} items
                      </span>
                      <span className="text-brand-600">{tr("browseMenu", lang)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>

      {cart && cartCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 p-3 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500">
                Cart from {cart.shopName}
              </p>
              <p className="text-sm font-bold text-slate-900">
                {cartCount} item{cartCount === 1 ? "" : "s"} ·{" "}
                {inr(cartSubtotal)}
              </p>
            </div>
            <Link href="/customer/cart" className="btn-primary px-5 py-2.5">
              View Cart →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
