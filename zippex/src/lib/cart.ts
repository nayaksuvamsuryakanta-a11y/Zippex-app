export type CartItem = {
  menuItemId: string;
  name: string;
  price: number;
  imageUrl?: string | null;
  quantity: number;
};

export type CartState = {
  shopId: string;
  shopName: string;
  items: CartItem[];
};

const STORAGE_KEY = "zippex_cart_v1";

export function loadCart(): CartState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CartState;
    if (!parsed?.shopId || !Array.isArray(parsed.items)) return null;
    return parsed.items.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCart(cart: CartState | null): void {
  if (typeof window === "undefined") return;
  if (!cart || cart.items.length === 0) {
    window.localStorage.removeItem(STORAGE_KEY);
  } else {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  }
  window.dispatchEvent(new Event("zippex-cart-change"));
}

export function clearCart(): void {
  saveCart(null);
}

export function getCartCount(cart: CartState | null): number {
  if (!cart) return 0;
  return cart.items.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartSubtotal(cart: CartState | null): number {
  if (!cart) return 0;
  return cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}
