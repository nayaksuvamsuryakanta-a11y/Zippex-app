"use client";

import { useState } from "react";
import { inr } from "@/lib/utils";

export type ShopMenuItem = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  category: string | null;
  isOutOfStock: boolean;
};

type FormState = {
  name: string;
  description: string;
  price: string;
  category: string;
  imageUrl: string;
};

const EMPTY_FORM: FormState = {
  name: "",
  description: "",
  price: "",
  category: "",
  imageUrl: "",
};

export function ShopMenuManager({
  items,
  onChanged,
}: {
  items: ShopMenuItem[];
  onChanged: () => void;
}) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  function startEdit(item: ShopMenuItem) {
    setEditingId(item.id);
    setForm({
      name: item.name,
      description: item.description || "",
      price: String(item.price),
      category: item.category || "",
      imageUrl: item.imageUrl || "",
    });
    setError(null);
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: Number(form.price),
        category: form.category.trim(),
        imageUrl: form.imageUrl.trim(),
      };
      const res = await fetch(
        editingId ? `/api/shop/items/${editingId}` : "/api/shop/items",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save item.");
        return;
      }
      resetForm();
      onChanged();
    } finally {
      setSaving(false);
    }
  }

  async function toggleStock(item: ShopMenuItem) {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/shop/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOutOfStock: !item.isOutOfStock }),
      });
      if (res.ok) onChanged();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: ShopMenuItem) {
    if (!confirm(`Delete "${item.name}" from your menu?`)) return;
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/shop/items/${item.id}`, {
        method: "DELETE",
      });
      if (res.ok) onChanged();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <form
        onSubmit={handleSave}
        className="card h-fit space-y-3.5 p-5 lg:col-span-2"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            {editingId ? "Edit Menu Item" : "Add Menu Item"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              Cancel edit
            </button>
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Item Name
          </label>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Organic Milk (1L)"
            required
            className="input"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Price (₹)
            </label>
            <input
              type="number"
              min={0}
              step={1}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              placeholder="45"
              required
              className="input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Category
            </label>
            <input
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="ପରିବା / Vegetables"
              className="input"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Description
          </label>
          <input
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Short product description"
            className="input"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Image URL (optional)
          </label>
          <input
            value={form.imageUrl}
            onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
            placeholder="https://..."
            className="input"
          />
        </div>

        <button type="submit" disabled={saving} className="btn-primary w-full">
          {saving
            ? "Saving..."
            : editingId
            ? "Update Item"
            : "Add to Menu"}
        </button>
      </form>

      <div className="space-y-3 lg:col-span-3">
        {items.length === 0 ? (
          <div className="card p-10 text-center text-sm text-slate-500">
            No items in your menu yet. Add your first product on the left.
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
            >
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className={`h-full w-full object-cover ${
                      item.isOutOfStock ? "grayscale opacity-70" : ""
                    }`}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-2xl">
                    📦
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    {item.name}
                  </h3>
                  {item.category && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {item.category}
                    </span>
                  )}
                  {item.isOutOfStock && (
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                      Out of stock
                    </span>
                  )}
                </div>
                {item.description && (
                  <p className="truncate text-xs text-slate-500">
                    {item.description}
                  </p>
                )}
                <p className="mt-1 text-sm font-black text-slate-900">
                  {inr(item.price)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => toggleStock(item)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    item.isOutOfStock
                      ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                      : "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                  }`}
                >
                  {item.isOutOfStock ? "Mark In Stock" : "Out of Stock"}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(item)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => handleDelete(item)}
                  className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
