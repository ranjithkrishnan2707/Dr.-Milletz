"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Zap,
} from "lucide-react";
import { useCart } from "@/components/providers/CartProvider";
import { formatCategoryName } from "@/lib/format-category-name";
import { ProductCard } from "@/components/shop/ProductCard";
import type { Product, ProductVariant, Review } from "@/types/ecommerce";

interface ProductDetailClientProps {
  product: Product;
  initialReviews: Review[];
  relatedProducts: Product[];
}

export function ProductDetailClient({
  product,
  initialReviews,
  relatedProducts,
}: ProductDetailClientProps) {
  const router = useRouter();
  const { addItem, toggleWishlist, isWishlisted } = useCart();

  const defaultVariant =
    product.variants.find((v) => v.is_default) ?? product.variants[0];
  const [selectedVariant, setSelectedVariant] = useState<
    ProductVariant | undefined
  >(defaultVariant);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [revName, setRevName] = useState("");
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState("");
  const [revComment, setRevComment] = useState("");
  const [revMsg, setRevMsg] = useState<string | null>(null);
  const [revSubmitting, setRevSubmitting] = useState(false);

  const images =
    product.images.length > 0
      ? product.images
      : ["/images/dr-milletz-logo.png"];
  const activeImage = images[activeImageIdx] ?? images[0];

  const activeVariant = selectedVariant ?? defaultVariant;
  const originalPrice = activeVariant?.original_price_inr ?? 0;
  const discountedPrice = activeVariant?.discounted_price_inr ?? 0;
  const discountPercent =
    originalPrice > discountedPrice && originalPrice > 0
      ? Math.round(((originalPrice - discountedPrice) / originalPrice) * 100)
      : 0;
  const stockQty = activeVariant?.stock_qty ?? 0;
  const inStock = stockQty > 0;
  const wishlisted = isWishlisted(product.id);

  function addCurrentToCart() {
    if (!activeVariant || !inStock) return;
    addItem(
      {
        key: `product:${product.id}:${activeVariant.id}`,
        itemType: "product",
        productId: product.id,
        variantId: activeVariant.id,
        slug: product.slug,
        name: product.name,
        weightLabel: activeVariant.weight_label,
        imageUrl: images[0],
        originalPriceInr: originalPrice,
        unitPriceInr: discountedPrice,
        maxStock: stockQty,
      },
      quantity
    );
  }

  function handleBuyNow() {
    addCurrentToCart();
    router.push("/checkout");
  }

  async function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    setRevMsg(null);
    setRevSubmitting(true);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: product.id,
          customer_name: revName,
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const data = (await res.json()) as { review?: Review; error?: string };
      if (!res.ok || !data.review) {
        setRevMsg(data.error ?? "Unable to submit review.");
        return;
      }
      setReviews((prev) => [data.review!, ...prev]);
      setRevName("");
      setRevTitle("");
      setRevComment("");
      setRevMsg("Thank you! Your review has been published.");
    } catch (error) {
      setRevMsg(
        error instanceof Error
          ? error.message
          : "Unable to submit review. Please try again."
      );
    } finally {
      setRevSubmitting(false);
    }
  }

  const fbtProducts = relatedProducts.slice(0, 2);

  return (
    <div className="mx-auto w-full max-w-7xl px-3 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-12">
        {/* Image Gallery */}
        <div className="lg:col-span-6">
          <div className="flex w-full min-w-0 flex-col gap-3 xl:flex-row">
            {images.length > 1 && (
              <div className="order-2 flex max-w-full gap-2 overflow-x-auto pb-1 xl:order-1 xl:max-h-[500px] xl:w-20 xl:flex-col xl:overflow-y-auto xl:overflow-x-hidden xl:pb-0">
                {images.map((img, idx) => (
                  <button
                    key={img + idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-natural-beige xl:h-20 xl:w-20 ${
                      idx === activeImageIdx
                        ? "border-deep-green"
                        : "border-beige-border"
                    }`}
                  >
                    <Image
                      src={img}
                      alt={`${product.name} thumbnail ${idx + 1}`}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="relative order-1 aspect-[4/5] w-full min-w-0 flex-1 overflow-hidden rounded-3xl border border-beige-border bg-natural-beige shadow-sm xl:order-2">
              <Image
                src={activeImage}
                alt={product.name}
                fill
                preload
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-contain p-2"
              />
            </div>
          </div>
        </div>

        {/* Purchase Info */}
        <div className="lg:col-span-6">
          <div className="flex items-center justify-between gap-4">
            <span className="rounded-full border border-muted-gold/45 bg-muted-gold-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-gold-dark">
              {product.category
                ? formatCategoryName(product.category.name)
                : "Dr. Milletz"}
            </span>
            <span className="text-xs font-mono text-dark-green/60">
              SKU: {product.sku}
              {activeVariant?.sku_suffix ? `-${activeVariant.sku_suffix}` : ""}
            </span>
          </div>

          <h1 className="mt-3 font-serif text-3xl font-bold text-dark-green sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-3 flex items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1 font-semibold text-dark-green">
              <Star className="h-4 w-4 text-muted-gold" fill="currentColor" />
              {product.avg_rating > 0 ? product.avg_rating.toFixed(1) : "5.0"}
            </span>
            <span className="text-dark-green/60">
              ({reviews.length} customer reviews)
            </span>
            <span
              className={`ml-auto rounded-full px-3 py-0.5 text-xs font-semibold ${
                inStock
                  ? "bg-natural-beige text-deep-green"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {inStock ? `In Stock (${stockQty} available)` : "Out of Stock"}
            </span>
          </div>

          <p className="mt-4 text-base leading-relaxed text-dark-green/80">
            {product.short_description}
          </p>

          <div className="mt-6 rounded-2xl border border-beige-border bg-card-white p-5">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-bold text-muted-gold-dark">
                Offer ₹{discountedPrice.toFixed(0)}
              </span>
              {originalPrice > discountedPrice && (
                <>
                  <span className="text-sm text-dark-green/55">
                    MRP{" "}
                    <span className="line-through">
                      ₹{originalPrice.toFixed(0)}
                    </span>
                  </span>
                  <span className="rounded-full bg-deep-forest px-3 py-0.5 text-xs font-bold text-warm-ivory">
                    Save {discountPercent}%
                  </span>
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-dark-green/60">
              Inclusive of all taxes • Free shipping above ₹499
            </p>

            {/* Weight Selection */}
            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-dark-green/75">
                Weight &amp; Price
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const selected = activeVariant?.id === variant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariant(variant);
                        setQuantity(1);
                      }}
                      className={`rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                        selected
                          ? "border-deep-green bg-deep-green text-warm-ivory"
                          : "border-beige-border bg-warm-ivory text-dark-green hover:bg-natural-beige"
                      }`}
                    >
                      {variant.weight_label} — ₹
                      {variant.discounted_price_inr.toFixed(0)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity + Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-full border border-beige-border bg-warm-ivory px-2 py-1">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-2 text-dark-green"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-8 text-center text-sm font-bold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(Math.max(1, stockQty), q + 1))
                  }
                  aria-label="Increase quantity"
                  className="p-2 text-dark-green"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!inStock}
                onClick={addCurrentToCart}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-deep-green px-6 py-3.5 text-sm font-semibold text-warm-ivory transition-colors hover:bg-deep-green-hover disabled:opacity-50"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Add to Cart</span>
              </button>

              <button
                type="button"
                disabled={!inStock}
                onClick={handleBuyNow}
                className="flex items-center justify-center gap-2 rounded-full bg-muted-gold px-6 py-3.5 text-sm font-bold text-dark-forest transition-colors hover:bg-deep-green-hover hover:text-warm-ivory disabled:opacity-50"
              >
                <Zap className="h-4 w-4" />
                <span>Buy Now</span>
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className={`rounded-full border p-3.5 transition-colors ${
                  wishlisted
                    ? "border-red-200 bg-red-50 text-red-600"
                    : "border-beige-border bg-warm-ivory text-dark-green hover:bg-natural-beige"
                }`}
              >
                <Heart
                  className="h-4 w-4"
                  fill={wishlisted ? "currentColor" : "none"}
                />
              </button>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-beige-border bg-natural-beige/50 p-5">
            <h2 className="font-serif text-lg font-bold text-dark-green">
              What’s Special About Dr. Milletz?
            </h2>
            {product.benefits.length > 0 ? (
              <ul className="mt-3 space-y-2 text-sm text-dark-green/85">
                {product.benefits.map((b, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-deep-green" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-dark-green/70">
                Product highlights have not been added yet.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Product Info, Ingredients, Prep, Storage & Nutrition */}
      <div className="mt-12 grid gap-6 md:grid-cols-2">
        <div className="space-y-6 rounded-2xl border border-beige-border bg-card-white p-4 sm:p-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-dark-green">
              Long Description
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-dark-green/80">
              {product.description || "No long description has been added."}
            </p>
          </div>
          <div>
            <h3 className="font-serif text-lg font-bold text-dark-green">
              Ingredients
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-dark-green/80">
              {product.ingredients || "Ingredients managed in Admin Dashboard."}
            </p>
          </div>
          {product.preparation_instructions.trim() && (
            <div>
              <h3 className="font-serif text-lg font-bold text-dark-green">
                Preparation Instructions
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-dark-green/80">
                {product.preparation_instructions}
              </p>
            </div>
          )}
          <div>
            <h3 className="font-serif text-lg font-bold text-dark-green">
              Storage Instructions
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-dark-green/80">
              {product.storage_instructions ||
                "No storage instructions have been added."}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-beige-border bg-card-white p-4 sm:p-6">
          <h2 className="font-serif text-xl font-bold text-dark-green">
            Nutritional Information
          </h2>
          {product.nutritional_info.length === 0 ? (
            <p className="mt-3 text-sm text-dark-green/70">
              Client-provided nutritional data will appear here.
            </p>
          ) : (
            <div className="mt-4 overflow-hidden rounded-xl border border-beige-border">
              <table className="w-full text-left text-sm">
                <thead className="bg-natural-beige text-xs uppercase text-dark-green">
                  <tr>
                    <th className="px-4 py-2.5">Attribute</th>
                    <th className="px-4 py-2.5">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-natural-beige">
                  {product.nutritional_info.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2.5 font-medium text-dark-green">
                        {row.nutrient}
                      </td>
                      <td className="px-4 py-2.5 text-dark-green/80">
                        {row.value}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {fbtProducts.length > 0 && (
            <div className="mt-8 border-t border-beige-border pt-6">
              <h3 className="font-serif text-lg font-bold text-dark-green">
                Frequently Bought Together
              </h3>
              <div className="mt-3 space-y-3">
                {fbtProducts.map((rel) => {
                  const rv = rel.variants[0];
                  return (
                    <div
                      key={rel.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-beige-border bg-warm-ivory/60 p-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-12 overflow-hidden rounded-lg bg-natural-beige">
                          <Image
                            src={rel.images[0] || "/images/dr-milletz-logo.png"}
                            alt={rel.name}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-dark-green">
                            {rel.name}
                          </p>
                          <p className="text-xs text-muted-gold-dark">
                            ₹{Number(rv?.discounted_price_inr ?? 0).toFixed(0)}
                          </p>
                        </div>
                      </div>
                      {rv && rv.stock_qty > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            addItem({
                              key: `product:${rel.id}:${rv.id}`,
                              itemType: "product",
                              productId: rel.id,
                              variantId: rv.id,
                              slug: rel.slug,
                              name: rel.name,
                              weightLabel: rv.weight_label,
                              imageUrl:
                                rel.images[0] || "/images/dr-milletz-logo.png",
                              originalPriceInr: rv.original_price_inr,
                              unitPriceInr: rv.discounted_price_inr,
                              maxStock: rv.stock_qty,
                            })
                          }
                          className="rounded-full bg-deep-green px-3.5 py-1.5 text-xs font-semibold text-warm-ivory hover:bg-deep-green-hover"
                        >
                          + Add
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Customer Reviews */}
      <section className="mt-12 grid gap-8 rounded-2xl border border-beige-border bg-card-white p-4 sm:p-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="font-serif text-2xl font-bold text-dark-green">
            Customer Reviews ({reviews.length})
          </h2>
          {reviews.length === 0 ? (
            <p className="mt-3 text-sm text-dark-green/70">
              Be the first to review {product.name}.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-natural-beige bg-warm-ivory/40 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-dark-green">
                      {rev.customer_name}
                    </span>
                    <span className="flex items-center gap-0.5 text-muted-gold">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5" fill="currentColor" />
                      ))}
                    </span>
                  </div>
                  {rev.title && (
                    <p className="mt-1 text-sm font-semibold text-dark-green">
                      {rev.title}
                    </p>
                  )}
                  <p className="mt-1 text-sm text-dark-green/80">
                    {rev.comment}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleReviewSubmit}
          className="space-y-3 rounded-2xl border border-beige-border bg-warm-ivory/60 p-5 lg:col-span-5"
        >
          <h3 className="font-serif text-lg font-bold text-dark-green">
            Write a Review
          </h3>
          <input
            type="text"
            required
            value={revName}
            onChange={(e) => setRevName(e.target.value)}
            placeholder="Your Name"
            className="w-full rounded-xl border border-beige-border bg-card-white px-3.5 py-2 text-sm"
          />
          <select
            value={revRating}
            onChange={(e) => setRevRating(Number(e.target.value))}
            className="w-full rounded-xl border border-beige-border bg-card-white px-3.5 py-2 text-sm"
          >
            <option value={5}>5 Stars — Excellent</option>
            <option value={4}>4 Stars — Very Good</option>
            <option value={3}>3 Stars — Good</option>
            <option value={2}>2 Stars — Fair</option>
            <option value={1}>1 Star — Needs Improvement</option>
          </select>
          <input
            type="text"
            value={revTitle}
            onChange={(e) => setRevTitle(e.target.value)}
            placeholder="Review Headline (optional)"
            className="w-full rounded-xl border border-beige-border bg-card-white px-3.5 py-2 text-sm"
          />
          <textarea
            required
            rows={3}
            value={revComment}
            onChange={(e) => setRevComment(e.target.value)}
            placeholder="Share your experience with taste and quality..."
            className="w-full rounded-xl border border-beige-border bg-card-white px-3.5 py-2 text-sm"
          />
          {revMsg && (
            <p className="text-xs font-semibold text-deep-green">{revMsg}</p>
          )}
          <button
            type="submit"
            disabled={revSubmitting}
            className="w-full rounded-full bg-deep-green px-5 py-2.5 text-sm font-semibold text-warm-ivory hover:bg-deep-green-hover disabled:opacity-50"
          >
            {revSubmitting ? "Submitting..." : "Submit Review"}
          </button>
        </form>
      </section>

      {relatedProducts.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-6 font-serif text-2xl font-bold text-dark-green">
            Related Products
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
