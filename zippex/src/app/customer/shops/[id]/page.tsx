"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CustomerNav } from "@/components/CustomerNav";
import { OpenClosedBadge } from "@/components/StatusBadge";
import {
  clearCart,
  getCartCount,
  getCartSubtotal,
  loadCart,
  saveCart,
  type CartState,
} from "@/lib/cart";
import { tr, useLang } from "@/lib/i18n";
import { inr } from "@/lib/utils";

type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  category: string | null;
  isOutOfStock: boolean;
};

type ShopDetail = {
  id: string;
  name: string;
  address: string;
  pinCode: string;
  isOpen: boolean;
  imageUrl: string | null;
  items: MenuItem[];
};

export default function ShopMenuPage() {
  const params = useParams<{ id: string }>();
  const shopId = params?.id;
  const [lang] = useLang();

  const [shop, setShop] = useState<ShopDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState<CartState | null>(null);
  const [conflictItem, setConflictItem] = useState<MenuItem | null>(null);

  useEffect(() => {
    setCart(loadCart());
    const sync = () => setCart(loadCart());
    window.addEventListener("zippex-cart-change", sync);
    return () => window.removeEventListener("zippex-cart-change", sync);
  }, []);

  useEffect(() => {
    if (!shopId) return;
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/customer/shops/${shopId}`);
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Shop not found.");
          return;
        }
        setShop(data);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [shopId]);

  const categories = useMemo(() => {
    if (!shop) return ["All"];
    const set = new Set<string>();
    for (const item of shop.items) {
      if (item.category) set.add(item.category);
    }
    return ["All", ...Array.from(set).sort()];
  }, [shop]);

  const filteredItems = useMemo(() => {
    if (!shop) return [];
    const q = search.trim().toLowerCase();
    return shop.items.filter((item) => {
      const catOk = category === "All" || item.category === category;
      const qOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.description?.toLowerCase().includes(q) ?? false) ||
        (item.category?.toLowerCase().includes(q) ?? false);
      return catOk && qOk;
    });
  }, [shop, search, category]);

  function quantityInCart(menuItemId: string): number {
    if (!cart || !shop || cart.shopId !== shop.id) return 0;
    return cart.items.find((i) => i.menuItemId === menuItemId)?.quantity ?? 0;
  }

  function addItem(item: MenuItem, forceReplace = false) {
    if (!shop || item.isOutOfStock) return;
    const current = loadCart();

    // Strict single-shop enforcement
    if (current && current.shopId !== shop.id && !forceReplace) {
      setConflictItem(item);
      return;
    }

    const base: CartState =
      !current || forceReplace
        ? { shopId: shop.id, shopName: shop.name, items: [] }
        : { ...current, items: [...current.items] };

    const existing = base.items.find((i) => i.menuItemId === item.id);
    if (existing) {
      existing.quantity = Math.min(99, existing.quantity + 1);
    } else {
      base.items.push({
        menuItemId: item.id,
        name: item.name,
        price: item.price,
        imageUrl: item.imageUrl,
        quantity: 1,
      });
    }

    saveCart(base);
    setCart(base);
    setConflictItem(null);
  }

  function decrementItem(item: MenuItem) {
    const current = loadCart();
    if (!current || !shop || current.shopId !== shop.id) return;
    const items = current.items
      .map((i) =>
        i.menuItemId === item.id ? { ...i, quantity: i.quantity - 1 } : i
      )
      .filter((i) => i.quantity > 0);
    const next = items.length > 0 ? { ...current, items } : null;
    saveCart(next);
    setCart(next);
  }

  const cartCount = getCartCount(cart);
  const cartSubtotal = getCartSubtotal(cart);

  return (
    <div className="min-h-screen pb-24">
      <CustomerNav />

      <main className="mx-auto max-w-6xl px-4 py-6">
        <Link
          href="/customer"
          className="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-brand-600"
        >
          ← Back to shops
        </Link>

        {loading ? (
          <div className="mt-4 h-48 animate-pulse rounded-2xl bg-white" />
        ) : error || !shop ? (
          <div className="mt-4 card p-8 text-center">
            <h1 className="text-lg font-bold text-slate-900">
              {error || "Shop unavailable"}
            </h1>
            <Link href="/customer" className="btn-primary mt-4">
              Browse available shops
            </Link>
          </div>
        ) : (
          <>
            {/* Shop Header */}
            <section className="mt-3 card overflow-hidden">
              <div className="flex flex-col sm:flex-row">
                <div className="h-44 w-full shrink-0 bg-slate-200 sm:h-auto sm:w-64">
                  {shop.imageUrl ? (
                    <img
                      src={shop.imageUrl}
                      alt={shop.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-4xl">
                      🛒
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-center p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-black text-slate-900">
                      {shop.name}
                    </h1>
                    <OpenClosedBadge isOpen={shop.isOpen} />
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{shop.address}</p>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    PIN {shop.pinCode} · {shop.items.length} products
                  </p>
                  {!shop.isOpen && (
                    <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                      This shop is currently closed. You can browse items, but
                      orders can only be placed when the shop is open.
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Search & Categories */}
            <section className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products, snacks, dairy..."
                className="input sm:max-w-sm"
              />
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                      category === cat
                        ? "border-brand-600 bg-brand-600 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-brand-300"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </section>

            {/* Menu Grid */}
            <section className="mt-5">
              {filteredItems.length === 0 ? (
                <div className="card p-10 text-center text-sm text-slate-500">
                  No items match your search.
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {filteredItems.map((item) => {
                    const qty = quantityInCart(item.id);
                    return (
                      <div
                        key={item.id}
                        className={`card flex flex-col overflow-hidden ${
                          item.isOutOfStock ? "opacity-75" : ""
                        }`}
                      >
                        <div className="relative h-36 w-full bg-slate-100">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className={`h-full w-full object-cover ${
                                item.isOutOfStock ? "grayscale" : ""
                              }`}
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-3xl">
                              📦
                            </div>
                          )}
                          {item.isOutOfStock && (
                            <span className="absolute left-2 top-2 rounded-full bg-slate-900/85 px-2.5 py-0.5 text-[11px] font-bold text-white">
                              {tr("outOfStock", lang)}
                            </span>
                          )}
                          {item.category && (
                            <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                              {item.category}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col p-3.5">
                          <h3 className="text-sm font-bold text-slate-900">
                            {item.name}
                          </h3>
                          {item.description && (
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                              {item.description}
                            </p>
                          )}
                          <div className="mt-auto flex items-center justify-between pt-3">
                            <span className="text-base font-black text-slate-900">
                              {inr(item.price)}
                            </span>
                            {item.isOutOfStock ? (
                              <button
                                disabled
                                className="rounded-lg bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500"
                              >
                                Unavailable
                              </button>
                            ) : qty > 0 ? (
                              <div className="inline-flex items-center overflow-hidden rounded-lg border border-brand-600 bg-brand-600 text-white">
                                <button
                                  type="button"
                                  onClick={() => decrementItem(item)}
                                  className="px-2.5 py-1 text-sm font-bold hover:bg-brand-700"
                                >
                                  −
                                </button>
                                <span className="px-2 text-xs font-bold">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => addItem(item)}
                                  className="px-2.5 py-1 text-sm font-bold hover:bg-brand-700"
                                >
                                  +
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => addItem(item)}
                                className="rounded-lg border border-brand-600 bg-brand-50 px-3.5 py-1.5 text-xs font-bold text-brand-700 hover:bg-brand-600 hover:text-white"
                              >
                                {tr("addToCart", lang)}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Single-shop conflict modal */}
      {conflictItem && cart && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md card p-6">
            <h2 className="text-lg font-bold text-slate-900">
              Replace cart items?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Your cart currently contains items from{" "}
              <strong>{cart.shopName}</strong>. Zippex only allows items from
              one shop per order. Clear your cart and add{" "}
              <strong>{conflictItem.name}</strong> from{" "}
              <strong>{shop?.name}</strong>?
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConflictItem(null)}
                className="btn-secondary"
              >
                Keep current cart
              </button>
              <button
                type="button"
                onClick={() => {
                  clearCart();
                  addItem(conflictItem, true);
                }}
                className="btn-danger"
              >
                Clear cart & add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom cart bar */}
      {cart && cartCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 p-3 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-500">
                {cart.shopName}
              </p>
              <p className="text-sm font-bold text-slate-900">
                {cartCount} item{cartCount === 1 ? "" : "s"} ·{" "}
                {inr(cartSubtotal)}
              </p>
            </div>
            <Link href="/customer/cart" className="btn-primary px-5 py-2.5">
              Proceed to Cart →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
