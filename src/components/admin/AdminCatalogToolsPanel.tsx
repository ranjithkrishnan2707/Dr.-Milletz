"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type FormEvent,
} from "react";
import Image from "next/image";
import { GripVertical, Pencil, Trash2 } from "lucide-react";
import { ImageCropDialog } from "@/components/admin/ImageCropDialog";
import { uploadAdminImage } from "@/lib/admin/upload-image";
import type {
  Banner,
  Category,
  Combo,
  Coupon,
  Product,
  Review,
} from "@/types/ecommerce";

async function adminRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(
      typeof data.error === "string"
        ? data.error
        : `Request failed (${response.status}).`
    );
  }
  return data as T;
}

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
  const [catImageUrl, setCatImageUrl] = useState("");
  const [catUploading, setCatUploading] = useState(false);
  const [categoryReordering, setCategoryReordering] = useState(false);
  const catFileInputRef = useRef<HTMLInputElement>(null);
  const categoryEditFileInputRef = useRef<HTMLInputElement>(null);
  const categoryToEditRef = useRef<Category | null>(null);
  const draggedCategoryIdRef = useRef<string | null>(null);
  const [categoryImageUpdatingId, setCategoryImageUpdatingId] = useState<
    string | null
  >(null);
  const [pendingCrop, setPendingCrop] = useState<
    | { file: File; target: "category" | "banner" }
    | { file: File; target: "category-edit"; category: Category }
    | null
  >(null);

  // Coupon quick form
  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"percentage" | "fixed">(
    "percentage"
  );
  const [couponValue, setCouponValue] = useState(10);
  const [couponMin, setCouponMin] = useState(299);

  // Banner quick form
  const [bannerImageUrl, setBannerImageUrl] = useState("");
  const [bannerImageAlt, setBannerImageAlt] = useState("");
  const [bannerUploading, setBannerUploading] = useState(false);
  const [bannerReordering, setBannerReordering] = useState(false);
  const [bannerPlacement, setBannerPlacement] = useState<"hero" | "promo">(
    "hero"
  );
  const bannerFileInputRef = useRef<HTMLInputElement>(null);
  const draggedBannerIdRef = useRef<string | null>(null);

  // Combo quick form
  const [comboName, setComboName] = useState("");
  const [comboOrig, setComboOrig] = useState(598);
  const [comboSale, setComboSale] = useState(479);
  const [comboVariantId, setComboVariantId] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const [c, cp, b, cb, p, r] = await Promise.all([
        adminRequest<{ categories?: Category[] }>("/api/admin/categories"),
        adminRequest<{ coupons?: Coupon[] }>("/api/admin/coupons"),
        adminRequest<{ banners?: Banner[] }>("/api/admin/banners"),
        adminRequest<{ combos?: Combo[] }>("/api/admin/combos"),
        adminRequest<{ products?: Product[] }>("/api/admin/products"),
        adminRequest<{ reviews?: Review[] }>("/api/admin/reviews"),
      ]);
      setCategories(c.categories ?? []);
      setCoupons(cp.coupons ?? []);
      setBanners(b.banners ?? []);
      setCombos(cb.combos ?? []);
      setProducts(p.products ?? []);
      setReviews(r.reviews ?? []);
    } catch (error) {
      setMsg(
        error instanceof Error ? error.message : "Unable to load catalog data."
      );
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadAll);
  }, [loadAll]);

  async function runMutation(
    url: string,
    init: RequestInit,
    successMessage: string,
    onSuccess?: () => void
  ) {
    try {
      await adminRequest(url, init);
      onSuccess?.();
      setMsg(successMessage);
      await loadAll();
    } catch (error) {
      setMsg(
        error instanceof Error ? error.message : "Unable to complete the action."
      );
    }
  }

  async function addCategory(e: FormEvent) {
    e.preventDefault();
    if (!catImageUrl) {
      setMsg("Upload a category image before adding the category.");
      return;
    }

    await runMutation(
      "/api/admin/categories",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: catName,
          description: catDesc,
          image_url: catImageUrl,
          sort_order:
            Math.max(-1, ...categories.map((category) => category.sort_order)) +
            1,
        }),
      },
      "Category added.",
      () => {
        setCatName("");
        setCatDesc("");
        setCatImageUrl("");
        if (catFileInputRef.current) {
          catFileInputRef.current.value = "";
        }
      }
    );
  }

  async function handleCategoryImageUpload(file: File | undefined) {
    if (!file) return;
    setCatUploading(true);
    setCatImageUrl("");
    setMsg(null);

    try {
      setCatImageUrl(await uploadAdminImage(file));
      setMsg("Category image uploaded. Add the category when ready.");
    } catch (error) {
      setMsg(
        error instanceof Error ? error.message : "Unable to upload category image."
      );
    } finally {
      setCatUploading(false);
    }
  }

  async function handleCategoryImageUpdate(file: File, category: Category) {
    setCategoryImageUpdatingId(category.id);
    setMsg(null);

    try {
      const imageUrl = await uploadAdminImage(file);
      await adminRequest(`/api/admin/categories/${category.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: category.name,
          slug: category.slug,
          description: category.description ?? "",
          image_url: imageUrl,
          sort_order: category.sort_order,
          is_active: category.is_active,
        }),
      });
      setMsg(`${category.name} image updated.`);
      await loadAll();
    } catch (error) {
      setMsg(
        error instanceof Error
          ? error.message
          : "Unable to update category image."
      );
    } finally {
      setCategoryImageUpdatingId(null);
    }
  }

  async function addCoupon(e: FormEvent) {
    e.preventDefault();
    await runMutation(
      "/api/admin/coupons",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponCode,
          discount_type: couponType,
          discount_value: couponValue,
          min_order_inr: couponMin,
        }),
      },
      "Coupon created.",
      () => setCouponCode("")
    );
  }

  async function reorderCategories(draggedId: string, targetId: string) {
    if (categoryReordering || draggedId === targetId) return;

    const fromIndex = categories.findIndex(
      (category) => category.id === draggedId
    );
    const toIndex = categories.findIndex(
      (category) => category.id === targetId
    );
    if (fromIndex === -1 || toIndex === -1) return;

    const reorderedCategories = [...categories];
    const [draggedCategory] = reorderedCategories.splice(fromIndex, 1);
    reorderedCategories.splice(toIndex, 0, draggedCategory);
    const orderedIds = reorderedCategories.map((category) => category.id);

    setCategoryReordering(true);
    setMsg("Saving category order...");
    setCategories(reorderedCategories);

    try {
      await adminRequest("/api/admin/categories/reorder", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: orderedIds }),
      });
      setMsg("Category order updated.");
      await loadAll();
    } catch (error) {
      setMsg(
        error instanceof Error
          ? error.message
          : "Unable to update category order."
      );
      await loadAll();
    } finally {
      setCategoryReordering(false);
    }
  }

  async function addBanner(e: FormEvent) {
    e.preventDefault();
    if (!bannerImageUrl) {
      setMsg("Upload a banner image first.");
      return;
    }

    await runMutation(
      "/api/admin/banners",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: bannerImageAlt || "Homepage carousel image",
          subtitle: "",
          placement: bannerPlacement,
          image_url: bannerImageUrl,
          sort_order:
            Math.max(
              -1,
              ...banners
                .filter((banner) => banner.placement === bannerPlacement)
                .map((banner) => banner.sort_order)
            ) + 1,
        }),
      },
      bannerPlacement === "hero"
        ? "Image added to the homepage carousel."
        : "Promo banner image added.",
      () => {
        setBannerImageUrl("");
        setBannerImageAlt("");
        setBannerPlacement("hero");
        if (bannerFileInputRef.current) {
          bannerFileInputRef.current.value = "";
        }
      }
    );
  }

  async function reorderHeroBanners(draggedId: string, targetId: string) {
    if (bannerReordering || draggedId === targetId) return;

    const heroBanners = banners.filter((banner) => banner.placement === "hero");
    const fromIndex = heroBanners.findIndex((banner) => banner.id === draggedId);
    const toIndex = heroBanners.findIndex((banner) => banner.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const reorderedBanners = [...heroBanners];
    const [draggedBanner] = reorderedBanners.splice(fromIndex, 1);
    reorderedBanners.splice(toIndex, 0, draggedBanner);
    const orderedIds = reorderedBanners.map((banner) => banner.id);

    setBannerReordering(true);
    setMsg("Saving carousel order...");
    setBanners([
      ...reorderedBanners,
      ...banners.filter((banner) => banner.placement !== "hero"),
    ]);

    try {
      await adminRequest("/api/admin/banners/reorder", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: orderedIds }),
      });
      setMsg("Carousel order updated.");
      await loadAll();
    } catch (error) {
      setMsg(
        error instanceof Error
          ? error.message
          : "Unable to update carousel order."
      );
      await loadAll();
    } finally {
      setBannerReordering(false);
    }
  }

  async function handleBannerImageUpload(file: File | undefined) {
    if (!file) return;
    setBannerUploading(true);
    setMsg(null);

    try {
      setBannerImageUrl(await uploadAdminImage(file));
      const fileAlt = file.name
        .replace(/\.[^.]+$/, "")
        .replace(/[-_]+/g, " ")
        .slice(0, 160);
      setBannerImageAlt(
        fileAlt.trim().length >= 2 ? fileAlt : "Homepage carousel image"
      );
      setMsg("Image uploaded. Add it to the carousel when ready.");
    } catch (error) {
      setMsg(
        error instanceof Error ? error.message : "Unable to upload banner image."
      );
    } finally {
      setBannerUploading(false);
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
    await runMutation(
      "/api/admin/combos",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: comboName,
          description: "Value combo offer",
          original_price_inr: comboOrig,
          combo_price_inr: comboSale,
          image_url:
            matchedProd.images[0] ??
            "/images/products/paruthi-paal-mix-200g.jpg",
          items: [
            {
              product_id: matchedProd.id,
              variant_id: comboVariantId,
              quantity: 2,
            },
          ],
        }),
      },
      "Combo offer created.",
      () => setComboName("")
    );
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
          <p className="mt-1 text-xs text-dark-green/65">
            Drag and drop categories to change their order in the store.
          </p>
          <form onSubmit={addCategory} className="mt-3 space-y-2">
            <div className="flex gap-2">
              <input
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Category name"
                className="min-w-0 flex-1 rounded-xl border border-beige-border px-3 py-1.5 text-sm"
              />
              <button
                type="submit"
                disabled={!catImageUrl || catUploading || categoryReordering}
                className="rounded-xl bg-deep-green px-4 py-1.5 text-xs font-semibold text-warm-ivory disabled:cursor-not-allowed disabled:opacity-50"
              >
                {catUploading ? "Uploading..." : "Add"}
              </button>
            </div>
            <label className="block text-xs font-semibold text-dark-green">
              Category image (required)
              <input
                ref={catFileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={catUploading}
                onChange={(e) => {
                  const file = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  if (file) setPendingCrop({ file, target: "category" });
                }}
                className="mt-1.5 block w-full rounded-xl border border-beige-border bg-warm-ivory px-3 py-2 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-natural-beige file:px-3 file:py-1.5 file:font-semibold file:text-dark-green"
              />
            </label>
            {catImageUrl && (
              <div className="flex items-center gap-3 rounded-xl border border-beige-border bg-warm-ivory/50 p-2.5">
                <Image
                  src={catImageUrl}
                  alt={`${catName || "Category"} preview`}
                  width={48}
                  height={48}
                  unoptimized
                  className="h-12 w-12 rounded-full object-cover"
                />
                <span className="text-xs font-medium text-dark-green">
                  Image ready to add
                </span>
              </div>
            )}
          </form>
          <input
            ref={categoryEditFileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-label="Choose a replacement category image"
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              e.currentTarget.value = "";
              const category = categoryToEditRef.current;
              categoryToEditRef.current = null;
              if (file && category) {
                setPendingCrop({ file, target: "category-edit", category });
              }
            }}
          />
          <ul className="mt-4 divide-y divide-natural-beige text-sm">
            {categories.map((c) => (
              <li
                key={c.id}
                draggable={!categoryReordering}
                onDragStart={(event) => {
                  draggedCategoryIdRef.current = c.id;
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", c.id);
                }}
                onDragOver={(event) => {
                  if (!categoryReordering) {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const draggedId =
                    draggedCategoryIdRef.current ||
                    event.dataTransfer.getData("text/plain");
                  draggedCategoryIdRef.current = null;
                  void reorderCategories(draggedId, c.id);
                }}
                onDragEnd={() => {
                  draggedCategoryIdRef.current = null;
                }}
                className={`flex items-center justify-between gap-3 py-2 ${
                  categoryReordering
                    ? "opacity-60"
                    : "cursor-grab active:cursor-grabbing"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <GripVertical
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-dark-green/50"
                  />
                  {c.image_url && (
                    <Image
                      src={c.image_url}
                      alt=""
                      width={36}
                      height={36}
                      unoptimized
                      className="h-9 w-9 rounded-full object-cover"
                    />
                  )}
                  {c.name}
                </span>
                <span className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label={`Edit ${c.name} category image`}
                    title="Edit category image"
                    disabled={
                      categoryReordering || categoryImageUpdatingId === c.id
                    }
                    onClick={() => {
                      categoryToEditRef.current = c;
                      categoryEditFileInputRef.current?.click();
                    }}
                    className="text-dark-green disabled:cursor-wait disabled:opacity-50"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${c.name} category`}
                    disabled={categoryReordering}
                    onClick={() =>
                      runMutation(
                        `/api/admin/categories/${c.id}`,
                        { method: "DELETE" },
                        "Category deleted."
                      )
                    }
                    className="text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </span>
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
                  aria-label={`Delete ${cp.code} coupon`}
                  onClick={() =>
                    runMutation(
                      `/api/admin/coupons/${cp.id}`,
                      { method: "DELETE" },
                      "Coupon deleted."
                    )
                  }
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
          <p className="mt-1 text-xs text-dark-green/70">
            Drag hero carousel images to change their position.
          </p>
          <form onSubmit={addBanner} className="mt-3 space-y-3">
            <label className="block text-xs font-semibold text-dark-green">
              Carousel Image
              <input
                ref={bannerFileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={bannerUploading}
                onChange={(e) => {
                  const file = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  if (file) setPendingCrop({ file, target: "banner" });
                }}
                className="mt-1.5 block w-full rounded-xl border border-beige-border bg-warm-ivory px-3 py-2 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-natural-beige file:px-3 file:py-1.5 file:font-semibold file:text-dark-green"
              />
            </label>
            {bannerImageUrl && (
              <div className="flex items-center gap-3 rounded-xl border border-beige-border bg-warm-ivory/50 p-2.5">
                <Image
                  src={bannerImageUrl}
                  alt={bannerImageAlt || "Banner image preview"}
                  width={96}
                  height={56}
                  unoptimized
                  className="h-14 w-24 rounded-lg object-cover"
                />
                <span className="text-xs font-medium text-dark-green">
                  Image ready to add
                </span>
              </div>
            )}
            <div className="flex gap-2">
              <select
                aria-label="Banner placement"
                value={bannerPlacement}
                onChange={(e) =>
                  setBannerPlacement(e.target.value as "hero" | "promo")
                }
                className="rounded-xl border border-beige-border px-2.5 py-1.5 text-xs"
              >
                <option value="hero">Hero carousel</option>
                <option value="promo">Promo</option>
              </select>
              <button
                type="submit"
                disabled={!bannerImageUrl || bannerUploading}
                className="rounded-xl bg-deep-green px-4 py-1.5 text-xs font-semibold text-warm-ivory disabled:cursor-not-allowed disabled:opacity-50"
              >
                {bannerUploading ? "Uploading..." : "Add Image"}
              </button>
            </div>
          </form>
          <ul className="mt-4 divide-y divide-natural-beige text-sm">
            {banners.map((b) => (
              <li
                key={b.id}
                draggable={b.placement === "hero" && !bannerReordering}
                onDragStart={(event) => {
                  draggedBannerIdRef.current = b.id;
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("text/plain", b.id);
                }}
                onDragOver={(event) => {
                  if (b.placement === "hero" && !bannerReordering) {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  const draggedId =
                    draggedBannerIdRef.current ||
                    event.dataTransfer.getData("text/plain");
                  draggedBannerIdRef.current = null;
                  if (b.placement === "hero") {
                    void reorderHeroBanners(draggedId, b.id);
                  }
                }}
                onDragEnd={() => {
                  draggedBannerIdRef.current = null;
                }}
                className={`flex items-center justify-between gap-3 py-2 ${
                  b.placement === "hero" && !bannerReordering
                    ? "cursor-grab active:cursor-grabbing"
                    : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  {b.placement === "hero" && (
                    <GripVertical
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-dark-green/50"
                    />
                  )}
                  {b.image_url ? (
                    <Image
                      src={b.image_url}
                      alt=""
                      width={64}
                      height={40}
                      unoptimized
                      className="h-10 w-16 rounded-md object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-16 items-center justify-center rounded-md bg-natural-beige text-[10px] text-dark-green/60">
                      No image
                    </span>
                  )}
                  <span className="text-xs font-medium text-dark-green">
                    {b.placement === "hero" ? "Hero carousel image" : "Promo image"}
                  </span>
                </div>
                <button
                  type="button"
                  aria-label={`Delete ${b.placement} banner image`}
                  onClick={() =>
                    runMutation(
                      `/api/admin/banners/${b.id}`,
                      { method: "DELETE" },
                      "Banner image deleted."
                    )
                  }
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
                  aria-label={`Delete ${cb.name} combo`}
                  onClick={() =>
                    runMutation(
                      `/api/admin/combos/${cb.id}`,
                      { method: "DELETE" },
                      "Combo deleted."
                    )
                  }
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
                  onClick={() =>
                    runMutation(
                      "/api/admin/reviews",
                      {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          id: r.id,
                          is_approved: !r.is_approved,
                        }),
                      },
                      r.is_approved ? "Review unapproved." : "Review approved."
                    )
                  }
                  className="rounded-lg border border-beige-border px-2.5 py-1 font-semibold"
                >
                  {r.is_approved ? "Approved" : "Approve"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    runMutation(
                      "/api/admin/reviews",
                      {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          id: r.id,
                          is_featured_testimonial: !r.is_featured_testimonial,
                        }),
                      },
                      r.is_featured_testimonial
                        ? "Review removed from featured testimonials."
                        : "Review featured."
                    )
                  }
                  className="rounded-lg border border-beige-border px-2.5 py-1 font-semibold"
                >
                  {r.is_featured_testimonial ? "Featured" : "Feature"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    runMutation(
                      `/api/admin/reviews?id=${encodeURIComponent(r.id)}`,
                      { method: "DELETE" },
                      "Review deleted."
                    )
                  }
                  className="text-red-600"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
      {pendingCrop && (
        <ImageCropDialog
          key={`${pendingCrop.file.name}-${pendingCrop.file.lastModified}-${pendingCrop.file.size}`}
          file={pendingCrop.file}
          aspectRatio={pendingCrop.target === "banner" ? 16 / 7 : 1}
          onCancel={() => setPendingCrop(null)}
          onCrop={(file) =>
            pendingCrop.target === "category"
              ? handleCategoryImageUpload(file)
              : pendingCrop.target === "category-edit"
                ? handleCategoryImageUpdate(file, pendingCrop.category)
                : handleBannerImageUpload(file)
          }
        />
      )}
    </div>
  );
}
