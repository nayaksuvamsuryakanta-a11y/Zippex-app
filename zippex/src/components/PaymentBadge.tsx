import { PAYMENT_STATUS_LABELS } from "@/lib/upi";

export function PaymentBadge({
  paymentType,
  paymentStatus,
}: {
  paymentType: string;
  paymentStatus?: string | null;
}) {
  const status = paymentStatus || "pending";
  const isUpi = paymentType === "UPI";

  let style = "border-slate-200 bg-slate-100 text-slate-700";
  let text = `${paymentType} · ${PAYMENT_STATUS_LABELS[status] ?? status}`;

  if (status === "paid") {
    style = "border-emerald-200 bg-emerald-50 text-emerald-800";
    text = "UPI · Paid ✓";
  } else if (status === "cod_collected") {
    style = "border-emerald-200 bg-emerald-50 text-emerald-800";
    text = "COD · Collected ✓";
  } else if (status === "failed") {
    style = "border-rose-200 bg-rose-50 text-rose-800";
    text = `${paymentType} · Failed`;
  } else if (isUpi) {
    style = "border-amber-200 bg-amber-50 text-amber-900";
    text = "UPI · Pending Verify";
  } else {
    style = "border-sky-200 bg-sky-50 text-sky-800";
    text = "COD · Collect Cash";
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      {text}
    </span>
  );
}
