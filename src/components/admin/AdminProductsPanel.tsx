"use client";

import { useState, useEffect, useCallback, type FormEvent } from "react";
import { Plus, Trash2, Upload, Edit3 } from "lucide-react";
import type { Category, Product } from "@/types/ecommerce";

interface VariantDraft {
  weight_label: string;
  sku_suffix: string;
  original_price_inr: number;
  discounted_price_inr: number;
  stock_qty: number;
}

export function AdminProductsPanel() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Form state
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [shortDesc, setShortDesc] = useState("");
  const [description, setDescription] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [prep, setPrep] = useState("");
  const [storage, setStorage] = useState("");
  const [imagesText, setImagesText] = useState(
    "/images/products/paruthi-paal-mix-200g.jpg"
  );
  const [benefitsText, setBenefitsText] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [isHealthMix, setIsHealthMix] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [variants, setVariants] = useState<VariantDraft[]>([
    {
      weight_label: "200g",
      sku_suffix: "200G",
      original_price_inr: 299,
      discounted_price_inr: 249,
      stock_qty: 50,
    },
  ]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch("/api/admin/products"),
        fetch("/api/admin/categories"),
      ]);
      const prodData = (await prodRes.json()) as { products?: Product[] };
      const catData = (await catRes.json()) as { categories?: Category[] };
      setProducts(prodData.products ?? []);
      setCategories(catData.categories ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function resetForm() {
    setEditingId(null);
    setSku("");
    setName("");
    setCategoryId("");
    setShortDesc("");
    setDescription("");
    setIngredients("");
    setPrep("");
    setStorage("");
    setImagesText("/images/products/paruthi-paal-mix-200g.jpg");
    setBenefitsText("");
    setIsFeatured(false);
    setIsBestSeller(false);
    setIsNewArrival(false);
    setIsHealthMix(false);
    setIsActive(true);
    setVariants([
      {
        weight_label: "200g",
        sku_suffix: "200G",
        original_price_inr: 299,
        discounted_price_inr: 249,
        stock_qty: 50,
      },
    ]);
  }

  function startEdit(p: Product) {
    setEditingId(p.id);
    setSku(p.sku);
    setName(p.name);
    setCategoryId(p.category_id ?? "");
    setShortDesc(p.short_description);
    setDescription(p.description);
    setIngredients(p.ingredients);
    setPrep(p.preparation_instructions);
    setStorage(p.storage_instructions);
    setImagesText((p.images ?? []).join("\n"));
    setBenefitsText((p.benefits ?? []).join("\n"));
    setIsFeatured(p.is_featured);
    setIsBestSeller(p.is_best_seller);
    setIsNewArrival(p.is_new_arrival);
    setIsHealthMix(p.is_health_mix);
    setIsActive(p.is_active);
    setVariants(
      (p.variants ?? []).map((v) => ({
        weight_label: v.weight_label,
        sku_suffix: v.sku_suffix,
        original_price_inr: Number(v.original_price_inr),
        discounted_price_inr: Number(v.discounted_price_inr),
        stock_qty: Number(v.stock_qty),
      }))
    );
    setShowForm(true);
  }

  async function handleImageUpload(file: File) {
    setUploading(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setFeedback(data.error ?? "Upload failed");
        return;
      }
      setImagesText((prev) =>
        prev.trim() ? `${prev.trim()}\n${data.url}` : data.url!
      );
      setFeedback("Image uploaded to cloud storage.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);

    const payload = {
      sku,
      name,
      category_id: categoryId || null,
      short_description: shortDesc,
      description,
      ingredients,
      preparation_instructions: prep,
      storage_instructions: storage,
      nutritional_info: [],
      benefits: benefitsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      images: imagesText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      is_featured: isFeatured,
      is_best_seller: isBestSeller,
      is_new_arrival: isNewArrival,
      is_health_mix: isHealthMix,
      is_active: isActive,
      variants: variants.map((v, idx) => ({
        ...v,
        is_default: idx === 0,
        sort_order: idx,
      })),
    };

    const url = editingId
      ? `/api/admin/products/${editingId}`
      : "/api/admin/products";
    const method = editingId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setFeedback(data.error ?? "Failed to save product");
      return;
    }

    setFeedback(editingId ? "Product updated." : "Product created.");
    setShowForm(false);
    resetForm();
    await loadData();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this product?")) return;
    const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
    if (res.ok) {
      setFeedback("Product deleted.");
      await loadData();
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-xl font-bold text-dark-green">
          Products ({products.length})
        </h2>
        <div className="flex gap-2">
          <a
            href="/api/export/excel?type=catalog"
            className="rounded-full border border-beige-border bg-card-white px-4 py-2 text-xs font-semibold text-dark-green hover:bg-natural-beige"
          >
            Export Catalog (.xlsx)
          </a>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm((s) => !s);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-deep-green px-4 py-2 text-xs font-semibold text-warm-ivory hover:bg-deep-green-hover"
          >
            <Plus className="h-4 w-4" />
            <span>{showForm ? "Close Form" : "Add Product"}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <p className="rounded-xl border border-muted-gold/50 bg-muted-gold-soft px-4 py-2 text-xs font-semibold text-muted-gold-dark">
          {feedback}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-beige-border bg-card-white p-6"
        >
          <h3 className="font-serif text-lg font-bold text-dark-green">
            {editingId ? "Edit Product" : "New Product"}
          </h3>

          <div className="grid gap-4 sm:grid-cols-3">
            <input
              required
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="SKU (e.g. DRM-PPM-200)"
              className="rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Product Name"
              className="rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="rounded-xl border border-beige-border px-3 py-2 text-sm"
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <input
            value={shortDesc}
            onChange={(e) => setShortDesc(e.target.value)}
            placeholder="Short description"
            className="w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Full description"
              className="rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
              placeholder="Ingredients"
              className="rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              value={prep}
              onChange={(e) => setPrep(e.target.value)}
              placeholder="Preparation instructions"
              className="rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              value={storage}
              onChange={(e) => setStorage(e.target.value)}
              placeholder="Storage instructions"
              className="rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase text-dark-green/70">
                  Image URLs (one per line)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-deep-green underline">
                  <Upload className="h-3.5 w-3.5" />
                  <span>{uploading ? "Uploading..." : "Upload Image"}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageUpload(file);
                    }}
                  />
                </label>
              </div>
              <textarea
                rows={3}
                value={imagesText}
                onChange={(e) => setImagesText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 font-mono text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase text-dark-green/70">
                Approved Benefits (one per line)
              </label>
              <textarea
                rows={3}
                value={benefitsText}
                onChange={(e) => setBenefitsText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-beige-border px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs font-semibold text-dark-green">
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Featured
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isBestSeller}
                onChange={(e) => setIsBestSeller(e.target.checked)}
              />
              Best Seller
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isNewArrival}
                onChange={(e) => setIsNewArrival(e.target.checked)}
              />
              New Arrival
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isHealthMix}
                onChange={(e) => setIsHealthMix(e.target.checked)}
              />
              Health Mix
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Active
            </label>
          </div>

          <div className="space-y-2 border-t border-beige-border pt-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase text-dark-green">
                Weight Variants &amp; Inventory
              </p>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      weight_label: "500g",
                      sku_suffix: "500G",
                      original_price_inr: 499,
                      discounted_price_inr: 449,
                      stock_qty: 30,
                    },
                  ])
                }
                className="text-xs font-semibold text-deep-green underline"
              >
                + Add Variant
              </button>
            </div>
            {variants.map((v, idx) => (
              <div key={idx} className="grid gap-2 sm:grid-cols-6">
                <input
                  value={v.weight_label}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, weight_label: e.target.value }
                          : item
                      )
                    )
                  }
                  placeholder="Weight (200g)"
                  className="rounded-lg border border-beige-border px-2.5 py-1.5 text-xs"
                />
                <input
                  value={v.sku_suffix}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, sku_suffix: e.target.value }
                          : item
                      )
                    )
                  }
                  placeholder="SKU Suffix"
                  className="rounded-lg border border-beige-border px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  value={v.original_price_inr}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? {
                              ...item,
                              original_price_inr: Number(e.target.value),
                            }
                          : item
                      )
                    )
                  }
                  placeholder="MRP ₹"
                  className="rounded-lg border border-beige-border px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  value={v.discounted_price_inr}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? {
                              ...item,
                              discounted_price_inr: Number(e.target.value),
                            }
                          : item
                      )
                    )
                  }
                  placeholder="Sale ₹"
                  className="rounded-lg border border-beige-border px-2.5 py-1.5 text-xs"
                />
                <input
                  type="number"
                  value={v.stock_qty}
                  onChange={(e) =>
                    setVariants((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, stock_qty: Number(e.target.value) }
                          : item
                      )
                    )
                  }
                  placeholder="Stock"
                  className="rounded-lg border border-beige-border px-2.5 py-1.5 text-xs"
                />
                {variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-xs text-red-600 underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="rounded-full bg-deep-green px-6 py-2.5 text-xs font-semibold text-warm-ivory hover:bg-deep-green-hover"
          >
            {editingId ? "Save Changes" : "Create Product"}
          </button>
        </form>
      )}

      <div className="overflow-x-auto rounded-2xl border border-beige-border bg-card-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-beige-border bg-natural-beige/70 text-xs uppercase text-dark-green">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Variants &amp; Stock</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-natural-beige">
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center">
                  Loading products...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center">
                  No products yet. Add your first product above.
                </td>
              </tr>
            ) : (
              products.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-semibold text-dark-green">
                    {p.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                  <td className="px-4 py-3 text-xs">
                    {(p.variants ?? []).map((v) => (
                      <div key={v.id}>
                        {v.weight_label}: ₹{v.discounted_price_inr} (Stock:{" "}
                        {v.stock_qty})
                      </div>
                    ))}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {p.is_active ? "Active" : "Draft"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => startEdit(p)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-deep-green"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
