"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CustomerNav } from "@/components/CustomerNav";
import {
  clearCart,
  getCartSubtotal,
  loadCart,
  saveCart,
  type CartState,
} from "@/lib/cart";
import { inr } from "@/lib/utils";

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState<CartState | null>(null);
  const [village, setVillage] = useState("");
  const [landmark, setLandmark] = useState("");
  const [block, setBlock] = useState("Aul");
  const [district, setDistrict] = useState("Kendrapara");
  const [stateName, setStateName] = useState("Odisha");
  const [pinCode, setPinCode] = useState("754219");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCart(loadCart());
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((me) => {
        if (me?.activePinCode) {
          setPinCode(me.activePinCode);
          if (me.activePinCode === "754213") setBlock("Pattamundai");
          else if (me.activePinCode === "754211") setBlock("Kendrapara");
        }
        if (me?.deliveryAddress) {
          const parts = String(me.deliveryAddress)
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
          if (parts.length > 0) setVillage(parts.slice(0, 2).join(", "));
          const nearPart = parts.find((p) =>
            p.toLowerCase().startsWith("near ")
          );
          if (nearPart) setLandmark(nearPart);
        }
      })
      .catch(() => {});
  }, []);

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

    if (!village.trim()) {
      setError("Please enter your Village / Sahi / Ward.");
      return;
    }
    if (!/^\d{6}$/.test(pinCode.trim())) {
      setError("Please enter a valid 6-digit PIN code.");
      return;
    }

    const composedAddress = [
      village.trim(),
      landmark.trim(),
      `Block: ${block.trim() || "Aul"}`,
      `Dist: ${district.trim() || "Kendrapara"}`,
      `${stateName.trim() || "Odisha"} - ${pinCode.trim()}`,
    ]
      .filter(Boolean)
      .join(", ");

    setPlacing(true);
    try {
      const res = await fetch("/api/customer/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopId: cart.shopId,
          deliveryAddress: composedAddress,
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

  return (
    <div className="min-h-screen">
      <CustomerNav />

      <main className="mx-auto max-w-4xl px-4 py-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black text-slate-900">Your Cart</h1>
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
              Browse shops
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
                    Delivery Address (Odisha)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Aul, Kendrapara local delivery details
                  </p>
                </div>

                {error && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                    {error}
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Village / Sahi / Ward (ଗ୍ରାମ / ସାହି)
                  </label>
                  <input
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder="Balisahi, Ward 4"
                    required
                    className="input"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Landmark (ଚିହ୍ନ)
                  </label>
                  <input
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    placeholder="Near Aul Bus Stand / Aul Hat"
                    className="input"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Block
                    </label>
                    <input
                      value={block}
                      onChange={(e) => setBlock(e.target.value)}
                      required
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      District
                    </label>
                    <input
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      required
                      className="input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      State
                    </label>
                    <input
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      required
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      PIN Code
                    </label>
                    <input
                      inputMode="numeric"
                      maxLength={6}
                      value={pinCode}
                      onChange={(e) =>
                        setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                      }
                      placeholder="754219"
                      required
                      className="input font-mono"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  <p className="font-bold">Payment Method: Cash on Delivery</p>
                  <p className="mt-0.5 text-emerald-800">
                    Pay in ₹ cash when your order arrives.
                  </p>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-3 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Item subtotal</span>
                    <span className="font-semibold text-slate-900">
                      {inr(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Delivery fee</span>
                    <span>Added from platform settings</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={placing}
                  className="btn-primary w-full py-3"
                >
                  {placing ? "Placing order..." : "Place COD Order"}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
