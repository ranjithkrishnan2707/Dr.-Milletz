"use client";

import { useState, useEffect, useCallback, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import type {
  Banner,
  Category,
  Combo,
  Coupon,
  Product,
  Review,
} from "@/types/ecommerce";

export function AdminCatalogToolsPanel() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [combos, setCombos] = useState<Combo[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  // Category quick form
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");

  // Coupon quick form
  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"percentage" | "fixed">(
    "percentage"
  );
  const [couponValue, setCouponValue] = useState(10);
  const [couponMin, setCouponMin] = useState(299);

  // Banner quick form
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [bannerPlacement, setBannerPlacement] = useState<"hero" | "promo">(
    "hero"
  );

  // Combo quick form
  const [comboName, setComboName] = useState("");
  const [comboOrig, setComboOrig] = useState(598);
  const [comboSale, setComboSale] = useState(479);
  const [comboVariantId, setComboVariantId] = useState("");

  const loadAll = useCallback(async () => {
    const [cRes, cpRes, bRes, cbRes, pRes, rRes] = await Promise.all([
      fetch("/api/admin/categories"),
      fetch("/api/admin/coupons"),
      fetch("/api/admin/banners"),
      fetch("/api/admin/combos"),
      fetch("/api/admin/products"),
      fetch("/api/admin/reviews"),
    ]);
    const [c, cp, b, cb, p, r] = await Promise.all([
      cRes.json(),
      cpRes.json(),
      bRes.json(),
      cbRes.json(),
      pRes.json(),
      rRes.json(),
    ]);
    setCategories(c.categories ?? []);
    setCoupons(cp.coupons ?? []);
    setBanners(b.banners ?? []);
    setCombos(cb.combos ?? []);
    setProducts(p.products ?? []);
    setReviews(r.reviews ?? []);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function addCategory(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: catName, description: catDesc }),
    });
    if (res.ok) {
      setCatName("");
      setCatDesc("");
      setMsg("Category added.");
      loadAll();
    }
  }

  async function addCoupon(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: couponCode,
        discount_type: couponType,
        discount_value: couponValue,
        min_order_inr: couponMin,
      }),
    });
    if (res.ok) {
      setCouponCode("");
      setMsg("Coupon created.");
      loadAll();
    }
  }

  async function addBanner(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/banners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: bannerTitle,
        subtitle: bannerSubtitle,
        placement: bannerPlacement,
        image_url: "/images/products/paruthi-paal-mix-200g.jpg",
      }),
    });
    if (res.ok) {
      setBannerTitle("");
      setBannerSubtitle("");
      setMsg("Banner created.");
      loadAll();
    }
  }

  async function addCombo(e: FormEvent) {
    e.preventDefault();
    const matchedProd = products.find((p) =>
      p.variants.some((v) => v.id === comboVariantId)
    );
    if (!matchedProd) {
      setMsg("Select a product variant for the combo.");
      return;
    }
    const res = await fetch("/api/admin/combos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: comboName,
        description: "Value combo offer",
        original_price_inr: comboOrig,
        combo_price_inr: comboSale,
        image_url: matchedProd.images[0] ?? "/images/products/paruthi-paal-mix-200g.jpg",
        items: [
          {
            product_id: matchedProd.id,
            variant_id: comboVariantId,
            quantity: 2,
          },
        ],
      }),
    });
    if (res.ok) {
      setComboName("");
      setMsg("Combo offer created.");
      loadAll();
    }
  }

  return (
    <div className="space-y-8">
      {msg && (
        <p className="rounded-xl border border-muted-gold/50 bg-muted-gold-soft px-4 py-2 text-xs font-semibold text-muted-gold-dark">
          {msg}
        </p>
      )}

      {/* Categories & Coupons */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-beige-border bg-card-white p-5">
          <h3 className="font-serif text-lg font-bold text-dark-green">
            Categories ({categories.length})
          </h3>
          <form onSubmit={addCategory} className="mt-3 flex gap-2">
            <input
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category name"
              className="flex-1 rounded-xl border border-beige-border px-3 py-1.5 text-sm"
            />
            <button
              type="submit"
              className="rounded-xl bg-deep-green px-4 py-1.5 text-xs font-semibold text-warm-ivory"
            >
              Add
            </button>
          </form>
          <ul className="mt-4 divide-y divide-natural-beige text-sm">
            {categories.map((c) => (
              <li key={c.id} className="flex items-center justify-between py-2">
                <span>{c.name}</span>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/categories/${c.id}`, {
                      method: "DELETE",
                    });
                    loadAll();
                  }}
                  className="text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-beige-border bg-card-white p-5">
          <h3 className="font-serif text-lg font-bold text-dark-green">
            Coupons ({coupons.length})
          </h3>
          <form onSubmit={addCoupon} className="mt-3 grid grid-cols-4 gap-2">
            <input
              required
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="CODE"
              className="rounded-xl border border-beige-border px-2.5 py-1.5 text-xs uppercase"
            />
            <select
              value={couponType}
              onChange={(e) =>
                setCouponType(e.target.value as "percentage" | "fixed")
              }
              className="rounded-xl border border-beige-border px-2 py-1.5 text-xs"
            >
              <option value="percentage">%</option>
              <option value="fixed">₹</option>
            </select>
            <input
              type="number"
              value={couponValue}
              onChange={(e) => setCouponValue(Number(e.target.value))}
              placeholder="Val"
              className="rounded-xl border border-beige-border px-2.5 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="rounded-xl bg-deep-green px-3 py-1.5 text-xs font-semibold text-warm-ivory"
            >
              Create
            </button>
          </form>
          <div className="mt-2 flex items-center gap-2 text-xs text-dark-green/70">
            <span>Min Order ₹:</span>
            <input
              type="number"
              value={couponMin}
              onChange={(e) => setCouponMin(Number(e.target.value))}
              className="w-24 rounded border border-beige-border px-2 py-1"
            />
          </div>
          <ul className="mt-3 divide-y divide-natural-beige text-sm">
            {coupons.map((cp) => (
              <li key={cp.id} className="flex items-center justify-between py-2">
                <span>
                  <strong className="font-mono">{cp.code}</strong> —{" "}
                  {cp.discount_type === "percentage"
                    ? `${cp.discount_value}%`
                    : `₹${cp.discount_value}`}{" "}
                  (Min ₹{cp.min_order_inr})
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/coupons/${cp.id}`, {
                      method: "DELETE",
                    });
                    loadAll();
                  }}
                  className="text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Banners & Combos */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-beige-border bg-card-white p-5">
          <h3 className="font-serif text-lg font-bold text-dark-green">
            Banners ({banners.length})
          </h3>
          <form onSubmit={addBanner} className="mt-3 space-y-2">
            <input
              required
              value={bannerTitle}
              onChange={(e) => setBannerTitle(e.target.value)}
              placeholder="Banner Title"
              className="w-full rounded-xl border border-beige-border px-3 py-1.5 text-sm"
            />
            <div className="flex gap-2">
              <input
                value={bannerSubtitle}
                onChange={(e) => setBannerSubtitle(e.target.value)}
                placeholder="Subtitle"
                className="flex-1 rounded-xl border border-beige-border px-3 py-1.5 text-sm"
              />
              <select
                value={bannerPlacement}
                onChange={(e) =>
                  setBannerPlacement(e.target.value as "hero" | "promo")
                }
                className="rounded-xl border border-beige-border px-2.5 py-1.5 text-xs"
              >
                <option value="hero">Hero</option>
                <option value="promo">Promo</option>
              </select>
              <button
                type="submit"
                className="rounded-xl bg-deep-green px-4 py-1.5 text-xs font-semibold text-warm-ivory"
              >
                Add
              </button>
            </div>
          </form>
          <ul className="mt-4 divide-y divide-natural-beige text-sm">
            {banners.map((b) => (
              <li key={b.id} className="flex items-center justify-between py-2">
                <span>
                  [{b.placement}] {b.title}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/banners/${b.id}`, {
                      method: "DELETE",
                    });
                    loadAll();
                  }}
                  className="text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-beige-border bg-card-white p-5">
          <h3 className="font-serif text-lg font-bold text-dark-green">
            Combo Offers ({combos.length})
          </h3>
          <form onSubmit={addCombo} className="mt-3 space-y-2">
            <input
              required
              value={comboName}
              onChange={(e) => setComboName(e.target.value)}
              placeholder="Combo Title (e.g. Paruthi Paal Twin Pack)"
              className="w-full rounded-xl border border-beige-border px-3 py-1.5 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                required
                value={comboVariantId}
                onChange={(e) => setComboVariantId(e.target.value)}
                className="rounded-xl border border-beige-border px-2 py-1.5 text-xs"
              >
                <option value="">Select Product</option>
                {products.flatMap((p) =>
                  (p.variants ?? []).map((v) => (
                    <option key={v.id} value={v.id}>
                      {p.name} ({v.weight_label})
                    </option>
                  ))
                )}
              </select>
              <input
                type="number"
                value={comboOrig}
                onChange={(e) => setComboOrig(Number(e.target.value))}
                placeholder="MRP"
                className="rounded-xl border border-beige-border px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                value={comboSale}
                onChange={(e) => setComboSale(Number(e.target.value))}
                placeholder="Combo ₹"
                className="rounded-xl border border-beige-border px-2.5 py-1.5 text-xs"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-deep-green px-4 py-1.5 text-xs font-semibold text-warm-ivory"
            >
              Create Combo
            </button>
          </form>
          <ul className="mt-4 divide-y divide-natural-beige text-sm">
            {combos.map((cb) => (
              <li key={cb.id} className="flex items-center justify-between py-2">
                <span>
                  {cb.name} — ₹{cb.combo_price_inr}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/combos/${cb.id}`, {
                      method: "DELETE",
                    });
                    loadAll();
                  }}
                  className="text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Customer Reviews */}
      <section className="rounded-2xl border border-beige-border bg-card-white p-5">
        <h3 className="font-serif text-lg font-bold text-dark-green">
          Customer Reviews ({reviews.length})
        </h3>
        <div className="mt-3 divide-y divide-natural-beige text-sm">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div>
                <p className="font-semibold">
                  {r.customer_name} ({r.rating}★)
                </p>
                <p className="text-xs text-dark-green/75">{r.comment}</p>
              </div>
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/admin/reviews", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        id: r.id,
                        is_approved: !r.is_approved,
                      }),
                    });
                    loadAll();
                  }}
                  className="rounded-lg border border-beige-border px-2.5 py-1 font-semibold"
                >
                  {r.is_approved ? "Approved" : "Approve"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch("/api/admin/reviews", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        id: r.id,
                        is_featured_testimonial: !r.is_featured_testimonial,
                      }),
                    });
                    loadAll();
                  }}
                  className="rounded-lg border border-beige-border px-2.5 py-1 font-semibold"
                >
                  {r.is_featured_testimonial ? "Featured" : "Feature"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/reviews?id=${r.id}`, {
                      method: "DELETE",
                    });
                    loadAll();
                  }}
                  className="text-red-600"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
