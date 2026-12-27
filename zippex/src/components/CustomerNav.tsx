"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { getCartCount, loadCart } from "@/lib/cart";
import { tr, useLang } from "@/lib/i18n";

export function CustomerNav({ userLabel }: { userLabel?: string }) {
  const pathname = usePathname();
  const [lang] = useLang();
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    const sync = () => setCartCount(getCartCount(loadCart()));
    sync();
    window.addEventListener("zippex-cart-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("zippex-cart-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return (
    <Navbar
      role="customer"
      userLabel={userLabel}
      items={[
        {
          href: "/customer",
          label: tr("shops", lang),
          active:
            pathname === "/customer" || pathname.startsWith("/customer/shops"),
        },
        {
          href: "/customer/cart",
          label:
            cartCount > 0 ? `${tr("cart", lang)} (${cartCount})` : tr("cart", lang),
          active: pathname === "/customer/cart",
        },
        {
          href: "/customer/orders",
          label: tr("orders", lang),
          active: pathname.startsWith("/customer/orders"),
        },
      ]}
    />
  );
}
