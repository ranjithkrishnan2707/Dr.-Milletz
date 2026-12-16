"use client";

import { useState, useEffect, useCallback, type FormEvent } from "react";
import Link from "next/link";
import { Plus, Trash2, Upload, Edit3 } from "lucide-react";
import { ImageCropDialog } from "@/components/admin/ImageCropDialog";
import type { Category, Product } from "@/types/ecommerce";

interface VariantDraft {
  weight_label: string;
  sku_suffix: string;
  price_inr: string;
  discount_percent: string;
  stock_qty: number;
}

export function AdminProductsPanel() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [savedProductPath, setSavedProductPath] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageToCrop, setImageToCrop] = useState<File | null>(null);

  // Form state
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [shortDesc, setShortDesc] = useState("");
  const [description, setDescription] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [prep, setPrep] = useState("");
  const [storage, setStorage] = useState("");
  const [imagesText, setImagesText] = useState("");
  const [benefitsText, setBenefitsText] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [isBestSeller, setIsBestSeller] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(false);
  const [isHealthMix, setIsHealthMix] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [variants, setVariants] = useState<VariantDraft[]>([
    {
      weight_label: "",
      sku_suffix: "",
      price_inr: "",
      discount_percent: "0",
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
      const [prodData, catData] = (await Promise.all([
        prodRes.json(),
        catRes.json(),
      ])) as [
        { products?: Product[]; error?: string },
        { categories?: Category[]; error?: string },
      ];
      if (!prodRes.ok || !catRes.ok) {
        throw new Error(
          prodData.error ?? catData.error ?? "Unable to load products."
        );
      }
      setProducts(prodData.products ?? []);
      setCategories(catData.categories ?? []);
    } catch (error) {
      setFeedback(
        error instanceof Error ? error.message : "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadData);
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
    setImagesText("");
    setBenefitsText("");
    setIsFeatured(false);
    setIsBestSeller(false);
    setIsNewArrival(false);
    setIsHealthMix(false);
    setIsActive(true);
    setVariants([
      {
        weight_label: "",
        sku_suffix: "",
        price_inr: "",
        discount_percent: "0",
        stock_qty: 50,
      },
    ]);
  }

  function startEdit(p: Product) {
    setSavedProductPath(null);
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
      (p.variants ?? []).map((v) => {
        const originalPrice = Number(v.original_price_inr);
        const discountPercent =
          originalPrice > 0
            ? ((originalPrice - Number(v.discounted_price_inr)) /
                originalPrice) *
              100
            : 0;

        return {
          weight_label: v.weight_label,
          sku_suffix: v.sku_suffix,
          price_inr: String(originalPrice),
          discount_percent: discountPercent.toFixed(2),
          stock_qty: Number(v.stock_qty),
        };
      })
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
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSavedProductPath(null);

    if (
      variants.some(
        (variant) =>
          Number(variant.discount_percent) < 0 ||
          Number(variant.discount_percent) > 100
      )
    ) {
      setFeedback("Discount must be between 0 and 100 percent.");
      return;
    }

    setSaving(true);

    const payload = {
      sku,
      name,
      category_id: categoryId,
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
        weight_label: v.weight_label,
        sku_suffix:
          v.sku_suffix ||
          v.weight_label.trim().replace(/\s+/g, "").toUpperCase(),
        original_price_inr: Number(v.price_inr),
        discounted_price_inr: Number(
          (
            Number(v.price_inr) *
            (1 - Number(v.discount_percent) / 100)
          ).toFixed(2)
        ),
        stock_qty: v.stock_qty,
        is_default: idx === 0,
        sort_order: idx,
      })),
    };

    const url = editingId
      ? `/api/admin/products/${editingId}`
      : "/api/admin/products";
    const method = editingId ? "PATCH" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as {
        error?: string;
        product?: Pick<Product, "slug" | "is_active">;
      };
      if (!res.ok || !data.product) {
        setFeedback(data.error ?? "Failed to save product");
        return;
      }

      const productPath = data.product.is_active
        ? `/products/${encodeURIComponent(data.product.slug)}`
        : null;
      setSavedProductPath(productPath);
      setFeedback(
        productPath
          ? editingId
            ? "Product updated and published."
            : "Product created and published."
          : "Product saved as a draft. Activate it to show it on the storefront."
      );
      setShowForm(false);
      resetForm();
      await loadData();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Failed to save product.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this product?")) return;
    setSavedProductPath(null);
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "Failed to delete product.");
      }
      setFeedback("Product deleted.");
      await loadData();
    } catch (error) {
      setFeedback(
        error instanceof Error ? error.message : "Failed to delete product."
      );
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
        <div
          role="status"
          className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-muted-gold/50 bg-muted-gold-soft px-4 py-2 text-xs font-semibold text-muted-gold-dark"
        >
          <span>{feedback}</span>
          {savedProductPath && (
            <Link
              href={savedProductPath}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2"
            >
              View on storefront
            </Link>
          )}
        </div>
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
              name="sku"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="SKU (e.g. DRM-PPM-200)"
              className="rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
            <input
              required
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Product Name"
              className="rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
            <select
              required
              name="category_id"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="rounded-xl border border-beige-border px-3 py-2 text-sm"
            >
              <option value="">Select Category</option>
              {categories
                .filter((category) => category.is_active)
                .map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
            </select>
          </div>

          <input
            name="short_description"
            value={shortDesc}
            onChange={(e) => setShortDesc(e.target.value)}
            placeholder="Short description"
            className="w-full rounded-xl border border-beige-border px-3 py-2 text-sm"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <textarea
              rows={3}
              name="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Full description"
              className="rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              name="ingredients"
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
              placeholder="Ingredients"
              className="rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              name="preparation_instructions"
              value={prep}
              onChange={(e) => setPrep(e.target.value)}
              placeholder="Preparation instructions"
              className="rounded-xl border border-beige-border px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              name="storage_instructions"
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
                    name="image_upload"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.currentTarget.files?.[0];
                      e.currentTarget.value = "";
                      if (file) setImageToCrop(file);
                    }}
                  />
                </label>
              </div>
              <textarea
                rows={3}
                name="images"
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
                name="benefits"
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
                name="is_featured"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Featured
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                name="is_best_seller"
                checked={isBestSeller}
                onChange={(e) => setIsBestSeller(e.target.checked)}
              />
              Best Seller
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                name="is_new_arrival"
                checked={isNewArrival}
                onChange={(e) => setIsNewArrival(e.target.checked)}
              />
              New Arrival
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                name="is_health_mix"
                checked={isHealthMix}
                onChange={(e) => setIsHealthMix(e.target.checked)}
              />
              Health Mix
            </label>
            <label className="flex items-center gap-1.5">
              <input
                type="checkbox"
                name="is_active"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Active
            </label>
          </div>

          <div className="space-y-2 border-t border-beige-border pt-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase text-dark-green">
                  Weight Variants, Price &amp; Stock
                </p>
                <p className="mt-1 text-[11px] text-dark-green/65">
                  Set a price, discount percentage, and stock for each weight.
                  The offer price is calculated from the discount. Stock starts
                  at 50; SKU suffix is generated from weight.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setVariants((prev) => [
                    ...prev,
                    {
                      weight_label: "",
                      sku_suffix: "",
                      price_inr: "",
                      discount_percent: "0",
                      stock_qty: 50,
                    },
                  ])
                }
                className="text-xs font-semibold text-deep-green underline"
              >
                + Add Variant
              </button>
            </div>
            {variants.map((v, idx) => (
              <div
                key={idx}
                className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
              >
                <label className="block text-xs font-semibold text-dark-green">
                  <span>Weight</span>
                  <input
                    required
                    name={`variants[${idx}].weight_label`}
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
                    placeholder="e.g. 250g"
                    className="mt-1 w-full rounded-lg border border-beige-border px-2.5 py-2 text-sm font-normal"
                  />
                </label>
                <label className="block text-xs font-semibold text-dark-green">
                  <span>Price (₹)</span>
                  <input
                    required
                    name={`variants[${idx}].price_inr`}
                    type="number"
                    min="0"
                    step="0.01"
                    value={v.price_inr}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, price_inr: e.target.value }
                            : item
                        )
                      )
                    }
                    placeholder="Enter price"
                    className="mt-1 w-full rounded-lg border border-beige-border px-2.5 py-2 text-sm font-normal"
                  />
                </label>
                <label className="block text-xs font-semibold text-dark-green">
                  <span>Discount (%)</span>
                  <input
                    required
                    name={`variants[${idx}].discount_percent`}
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={v.discount_percent}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, discount_percent: e.target.value }
                            : item
                        )
                      )
                    }
                    placeholder="0"
                    className="mt-1 w-full rounded-lg border border-beige-border px-2.5 py-2 text-sm font-normal"
                  />
                </label>
                <label className="block text-xs font-semibold text-dark-green">
                  <span>Stock quantity</span>
                  <input
                    required
                    name={`variants[${idx}].stock_qty`}
                    type="number"
                    min="0"
                    step="1"
                    value={v.stock_qty}
                    onChange={(e) =>
                      setVariants((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? {
                                ...item,
                                stock_qty: Number(e.target.value),
                              }
                            : item
                        )
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-beige-border px-2.5 py-2 text-sm font-normal"
                  />
                </label>
                {variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-left text-xs text-red-600 underline sm:col-span-2 lg:col-span-1"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-full bg-deep-green px-6 py-2.5 text-xs font-semibold text-warm-ivory hover:bg-deep-green-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? "Saving..."
              : editingId
                ? "Save Changes"
                : "Create Product"}
          </button>
        </form>
      )}

      <div className="overflow-x-auto rounded-2xl border border-beige-border bg-card-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-beige-border bg-natural-beige/70 text-xs uppercase text-dark-green">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Weight Variants &amp; Inventory</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-natural-beige">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center">
                  Loading products...
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center">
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
                    {(p.variants ?? []).length > 0
                      ? p.variants.map((v) => (
                          <div key={v.id} className="whitespace-nowrap">
                            <span>₹{v.discounted_price_inr}</span>
                            {v.original_price_inr > v.discounted_price_inr && (
                              <span className="ml-1 text-dark-green/50 line-through">
                                ₹{v.original_price_inr}
                              </span>
                            )}
                          </div>
                        ))
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {(p.variants ?? []).length > 0
                      ? p.variants.map((v) => (
                          <div key={v.id} className="whitespace-nowrap">
                            {v.weight_label} · Stock: {v.stock_qty}
                          </div>
                        ))
                      : "—"}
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
      {imageToCrop && (
        <ImageCropDialog
          key={`${imageToCrop.name}-${imageToCrop.lastModified}-${imageToCrop.size}`}
          file={imageToCrop}
          aspectRatio={4 / 5}
          onCancel={() => setImageToCrop(null)}
          onCrop={handleImageUpload}
        />
      )}
    </div>
  );
}
