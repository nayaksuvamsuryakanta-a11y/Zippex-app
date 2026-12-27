const STEPS = [
  { key: "placed", label: "Placed" },
  { key: "accepted", label: "Accepted" },
  { key: "picked_up", label: "Picked Up" },
  { key: "delivered", label: "Delivered" },
] as const;

export function OrderTimeline({ status }: { status: string }) {
  if (status === "rejected" || status === "cancelled") {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
        {status === "rejected"
          ? "This order was rejected by the shop."
          : "This order was cancelled."}
      </div>
    );
  }

  const currentIndex = STEPS.findIndex((s) => s.key === status);

  return (
    <div className="grid grid-cols-4 gap-2">
      {STEPS.map((step, idx) => {
        const done = idx <= currentIndex;
        const current = idx === currentIndex;
        return (
          <div key={step.key} className="flex flex-col items-center gap-1.5">
            <div className="flex w-full items-center">
              <div
                className={`h-1 flex-1 rounded-full ${
                  idx === 0
                    ? "bg-transparent"
                    : idx <= currentIndex
                    ? "bg-emerald-500"
                    : "bg-slate-200"
                }`}
              />
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  done
                    ? current
                      ? "bg-brand-600 text-white ring-4 ring-brand-100"
                      : "bg-emerald-500 text-white"
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                {done && !current ? "✓" : idx + 1}
              </div>
              <div
                className={`h-1 flex-1 rounded-full ${
                  idx === STEPS.length - 1
                    ? "bg-transparent"
                    : idx < currentIndex
                    ? "bg-emerald-500"
                    : "bg-slate-200"
                }`}
              />
            </div>
            <span
              className={`text-center text-xs font-semibold ${
                done ? "text-slate-900" : "text-slate-400"
              }`}
            >
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
