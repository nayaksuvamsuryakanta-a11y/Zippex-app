"use client";

import { useState } from "react";

export type AdminPinCode = {
  id: string;
  code: string;
  city: string;
  isActive: boolean;
  shopCount: number;
};

export function AdminPinCodes({
  pincodes,
  onChanged,
}: {
  pincodes: AdminPinCode[];
  onChanged: () => void;
}) {
  const [code, setCode] = useState("");
  const [city, setCity] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/pincodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim(), city: city.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not add PIN code.");
        return;
      }
      setCode("");
      setCity("");
      onChanged();
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(pin: AdminPinCode) {
    setError(null);
    setBusyCode(pin.code);
    try {
      const res = await fetch(`/api/admin/pincodes/${pin.code}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !pin.isActive }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update PIN code.");
        return;
      }
      onChanged();
    } finally {
      setBusyCode(null);
    }
  }

  async function handleDelete(pin: AdminPinCode) {
    if (!confirm(`Delete PIN code ${pin.code} (${pin.city})?`)) return;
    setError(null);
    setBusyCode(pin.code);
    try {
      const res = await fetch(`/api/admin/pincodes/${pin.code}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not delete PIN code.");
        return;
      }
      onChanged();
    } finally {
      setBusyCode(null);
    }
  }

  return (
    <div className="space-y-5">
      <form onSubmit={handleAdd} className="card p-5">
        <h2 className="text-base font-bold text-slate-900">Add PIN Code</h2>
        {error && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              6-digit Code
            </label>
            <input
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              maxLength={6}
              placeholder="754221"
              required
              className="input w-36 font-mono"
            />
          </div>
          <div className="flex-1 min-w-[180px]">
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              City
            </label>
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Rajkanika, Kendrapara"
              required
              className="input"
            />
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Adding..." : "Add PIN"}
          </button>
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">PIN Code</th>
              <th className="px-4 py-3">City</th>
              <th className="px-4 py-3">Shops</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pincodes.map((pin) => (
              <tr key={pin.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono font-bold text-slate-900">
                  {pin.code}
                </td>
                <td className="px-4 py-3 text-slate-700">{pin.city}</td>
                <td className="px-4 py-3 font-semibold text-slate-700">
                  {pin.shopCount}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      pin.isActive
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-slate-100 text-slate-600"
                    }`}
                  >
                    {pin.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-2">
                    <button
                      type="button"
                      disabled={busyCode === pin.code}
                      onClick={() => handleToggle(pin)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      {pin.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      disabled={busyCode === pin.code}
                      onClick={() => handleDelete(pin)}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
