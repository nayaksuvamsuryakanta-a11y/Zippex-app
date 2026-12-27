"use client";

import { useState } from "react";

export function ShopRegistration({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [address, setAddress] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [fssaiNumber, setFssaiNumber] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/shop/me", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          mobile: mobile.trim(),
          address: address.trim(),
          pinCode: pinCode.trim(),
          fssaiNumber: fssaiNumber.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not register shop.");
        return;
      }
      onCreated();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl card p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
        Partner Onboarding
      </p>
      <h1 className="mt-1 text-2xl font-black text-slate-900">
        Register your shop
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        Submitted shops start in <strong>Pending Approval</strong> and become
        visible to customers once an admin approves them.
      </p>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Shop Name
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Green Valley Mart"
            required
            className="input"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Shop Contact Mobile
            </label>
            <input
              value={mobile}
              onChange={(e) =>
                setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              placeholder="9112233445"
              maxLength={10}
              required
              className="input font-mono"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              PIN Code
            </label>
            <input
              value={pinCode}
              onChange={(e) =>
                setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="754219"
              maxLength={6}
              required
              className="input font-mono"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Shop Address
          </label>
          <textarea
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Main Road, Near Aul Bus Stand, Aul, Kendrapara, Odisha 754219"
            required
            className="input"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            FSSAI License Number
          </label>
          <input
            value={fssaiNumber}
            onChange={(e) => setFssaiNumber(e.target.value)}
            placeholder="21024001000199"
            required
            className="input font-mono"
          />
        </div>
        <button type="submit" disabled={saving} className="btn-primary w-full">
          {saving ? "Submitting..." : "Submit for Admin Approval"}
        </button>
      </form>
    </div>
  );
}
