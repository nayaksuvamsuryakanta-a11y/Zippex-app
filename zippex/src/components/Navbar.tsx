"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { LanguageToggle } from "@/components/LanguageToggle";
import { tr, useLang } from "@/lib/i18n";

type NavItem = { href: string; label: string; active?: boolean };

export function Navbar({
  role,
  userLabel,
  items = [],
}: {
  role: "customer" | "shop" | "admin" | "driver";
  userLabel?: string;
  items?: NavItem[];
}) {
  const router = useRouter();
  const [lang] = useLang();
  const [loggingOut, setLoggingOut] = useState(false);

  const roleBadge = {
    customer: "bg-sky-50 text-sky-700 border-sky-200",
    shop: "bg-emerald-50 text-emerald-700 border-emerald-200",
    admin: "bg-purple-50 text-purple-700 border-purple-200",
    driver: "bg-amber-50 text-amber-800 border-amber-200",
  }[role];

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-sm font-black text-white">
              Z
            </span>
            <div className="leading-tight">
              <span className="block text-base font-extrabold tracking-tight text-slate-900">
                Zippex
              </span>
              <span className="hidden text-[10px] font-semibold text-slate-500 sm:block">
                Aul, Kendrapara
              </span>
            </div>
          </Link>
          <span
            className={`hidden rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize sm:inline-flex ${roleBadge}`}
          >
            {role}
          </span>
        </div>

        <nav className="flex items-center gap-1 overflow-x-auto">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                item.active
                  ? "bg-brand-50 text-brand-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageToggle />
          {userLabel && (
            <span className="hidden text-xs font-medium text-slate-500 md:inline">
              {userLabel}
            </span>
          )}
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            {loggingOut ? "..." : tr("logout", lang)}
          </button>
        </div>
      </div>
    </header>
  );
}
