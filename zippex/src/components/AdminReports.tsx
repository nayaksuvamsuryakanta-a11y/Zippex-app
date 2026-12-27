"use client";

import { useCallback, useEffect, useState } from "react";
import { inr } from "@/lib/utils";

type GroupBy = "day" | "shop" | "pin";

type ReportResponse = {
  groupBy: GroupBy;
  summary: {
    totalOrders: number;
    deliveredOrders: number;
    activeOrders: number;
    cancelledOrders: number;
    rejectedOrders: number;
    grossSales: number;
    deliveryFees: number;
    commission: number;
    totalRevenue: number;
  };
  rows: {
    key: string;
    label: string;
    orders: number;
    grossSales: number;
    deliveryFees: number;
    commission: number;
    totalRevenue: number;
  }[];
};

export function AdminReports() {
  const [groupBy, setGroupBy] = useState<GroupBy>("day");
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async (g: GroupBy) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/reports/sales?groupBy=${g}`);
      if (res.ok) {
        setReport(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport(groupBy);
  }, [groupBy, loadReport]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Sales Reports</h2>
          <p className="text-xs text-slate-500">
            Aggregates delivered orders, revenue, delivery fees, and commission.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {(["day", "shop", "pin"] as GroupBy[]).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGroupBy(g)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                groupBy === g
                  ? "bg-brand-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              By {g === "pin" ? "PIN" : g}
            </button>
          ))}
        </div>
      </div>

      {report && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card p-4">
            <p className="text-xs font-semibold text-slate-500">
              Delivered Revenue
            </p>
            <p className="mt-1 text-2xl font-black text-slate-900">
              {inr(report.summary.totalRevenue)}
            </p>
            <p className="text-xs text-slate-500">
              {report.summary.deliveredOrders} delivered /{" "}
              {report.summary.totalOrders} total
            </p>
          </div>
          <div className="card p-4">
            <p className="text-xs font-semibold text-slate-500">Gross Sales</p>
            <p className="mt-1 text-2xl font-black text-slate-900">
              {inr(report.summary.grossSales)}
            </p>
            <p className="text-xs text-slate-500">
              Delivery fees: {inr(report.summary.deliveryFees)}
            </p>
          </div>
          <div className="card border-purple-200 bg-purple-50/70 p-4">
            <p className="text-xs font-semibold text-purple-800">
              Platform Commission
            </p>
            <p className="mt-1 text-2xl font-black text-purple-900">
              {inr(report.summary.commission)}
            </p>
            <p className="text-xs text-purple-700">Earned on delivered orders</p>
          </div>
          <div className="card p-4">
            <p className="text-xs font-semibold text-slate-500">
              Other Statuses
            </p>
            <p className="mt-1 text-sm font-bold text-slate-800">
              {report.summary.activeOrders} active
            </p>
            <p className="text-xs text-slate-500">
              {report.summary.cancelledOrders} cancelled ·{" "}
              {report.summary.rejectedOrders} rejected
            </p>
          </div>
        </div>
      )}

      <div className="card overflow-x-auto">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading report...
          </div>
        ) : !report || report.rows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No delivered orders yet to aggregate.
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">
                  {groupBy === "day"
                    ? "Date"
                    : groupBy === "shop"
                    ? "Shop"
                    : "PIN Code"}
                </th>
                <th className="px-4 py-3 text-right">Delivered Orders</th>
                <th className="px-4 py-3 text-right">Gross Sales</th>
                <th className="px-4 py-3 text-right">Delivery Fees</th>
                <th className="px-4 py-3 text-right">Commission</th>
                <th className="px-4 py-3 text-right">Total Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.rows.map((row) => (
                <tr key={row.key} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {row.label}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-700">
                    {row.orders}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-700">
                    {inr(row.grossSales)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-700">
                    {inr(row.deliveryFees)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-purple-700">
                    {inr(row.commission)}
                  </td>
                  <td className="px-4 py-3 text-right font-black text-slate-900">
                    {inr(row.totalRevenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
