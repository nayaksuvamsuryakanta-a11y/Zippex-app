"use client";

import { tr, useLang } from "@/lib/i18n";
import { SHOP_STATUS_LABELS, STATUS_LABELS } from "@/lib/utils";

const ORDER_STYLES: Record<string, string> = {
  placed: "bg-amber-50 text-amber-800 border-amber-200",
  accepted: "bg-sky-50 text-sky-800 border-sky-200",
  picked_up: "bg-indigo-50 text-indigo-800 border-indigo-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  rejected: "bg-rose-50 text-rose-800 border-rose-200",
  cancelled: "bg-slate-100 text-slate-700 border-slate-300",
};

const SHOP_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  approved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  rejected: "bg-rose-50 text-rose-800 border-rose-200",
  blocked: "bg-red-100 text-red-900 border-red-300",
};

export function OrderStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        ORDER_STYLES[status] ?? "bg-slate-100 text-slate-700 border-slate-200"
      }`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function ShopStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        SHOP_STYLES[status] ?? "bg-slate-100 text-slate-700 border-slate-200"
      }`}
    >
      {SHOP_STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function OpenClosedBadge({ isOpen }: { isOpen: boolean }) {
  const [lang] = useLang();
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        isOpen
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-slate-200 bg-slate-100 text-slate-600"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          isOpen ? "bg-emerald-500" : "bg-slate-400"
        }`}
      />
      {isOpen ? tr("open", lang) : tr("closed", lang)}
    </span>
  );
}
