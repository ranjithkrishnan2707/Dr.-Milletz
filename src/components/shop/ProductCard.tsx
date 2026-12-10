"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, Heart, ShoppingBag, Star } from "lucide-react";
import { useCart } from "@/components/providers/CartProvider";
import type { Product, ProductVariant } from "@/types/ecommerce";

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { addItem, toggleWishlist, isWishlisted } = useCart();
  const defaultVariant =
    product.variants.find((v) => v.is_default) ?? product.variants[0];
  const [selectedVariant, setSelectedVariant] = useState<
    ProductVariant | undefined
  >(defaultVariant);

  const activeVariant = selectedVariant ?? defaultVariant;
  const originalPrice = activeVariant?.original_price_inr ?? 0;
  const discountedPrice = activeVariant?.discounted_price_inr ?? 0;
  const discountPercent =
    originalPrice > discountedPrice && originalPrice > 0
      ? Math.round(((originalPrice - discountedPrice) / originalPrice) * 100)
      : 0;
  const inStock = (activeVariant?.stock_qty ?? 0) > 0;
  const wishlisted = isWishlisted(product.id);
  const imageSrc = product.images[0] || "/images/dr-milletz-logo.jpg";

  function handleAddToCart() {
    if (!activeVariant || !inStock) return;
    addItem({
      key: `product:${product.id}:${activeVariant.id}`,
      itemType: "product",
      productId: product.id,
      variantId: activeVariant.id,
      slug: product.slug,
      name: product.name,
      weightLabel: activeVariant.weight_label,
      imageUrl: imageSrc,
      originalPriceInr: originalPrice,
      unitPriceInr: discountedPrice,
      maxStock: activeVariant.stock_qty,
    });
  }

  return (
    <article className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-beige-border bg-card-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/5] overflow-hidden border-b border-beige-border bg-natural-beige">
        <Image
          src={imageSrc}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {discountPercent > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-deep-forest px-2.5 py-1 text-[11px] font-bold text-warm-ivory shadow-xs">
            {discountPercent}% OFF
          </span>
        )}

        <div className="absolute right-3 top-3 z-20 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full border shadow-xs transition-colors ${
              wishlisted
                ? "border-red-200 bg-red-50 text-red-600"
                : "border-beige-border bg-card-white/95 text-dark-green hover:text-red-600"
            }`}
          >
            <Heart
              className="h-4 w-4"
              fill={wishlisted ? "currentColor" : "none"}
            />
          </button>

          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              aria-label={`Quick view ${product.name}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-beige-border bg-card-white/95 text-dark-green shadow-xs transition-colors hover:bg-natural-beige"
            >
              <Eye className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <Link
        href={`/products/${product.slug}`}
        aria-label={`View ${product.name} details`}
        className="absolute inset-0 z-10 rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-green"
      />

      <div className="flex flex-1 flex-col justify-between p-3 sm:p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="min-w-0 flex-1 truncate text-[10px] font-semibold uppercase tracking-wider text-muted-gold-dark sm:text-[11px]">
              {product.category?.name ?? "Dr. Milletz"}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-dark-green/80 sm:text-xs">
              <Star
                className="h-3 w-3 text-muted-gold sm:h-3.5 sm:w-3.5"
                fill="currentColor"
              />
              <span>
                {product.avg_rating > 0 ? product.avg_rating.toFixed(1) : "5.0"}
              </span>
              <span className="text-dark-green/50">
                ({product.review_count})
              </span>
            </span>
          </div>

          <h3 className="mt-1.5 line-clamp-2 font-serif text-base font-bold text-dark-green sm:text-lg">
            {product.name}
          </h3>

          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-dark-green/70">
            {product.short_description}
          </p>

          {product.variants.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {product.variants.map((variant) => {
                const isSelected = activeVariant?.id === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariant(variant)}
                    className={`relative z-20 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      isSelected
                        ? "border-deep-green bg-deep-green text-warm-ivory"
                        : "border-beige-border bg-warm-ivory/60 text-dark-green hover:bg-natural-beige"
                    }`}
                  >
                    {variant.weight_label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-4 border-t border-natural-beige pt-3.5">
          <div className="flex items-baseline justify-between gap-1">
            <div className="flex min-w-0 items-baseline gap-1 sm:gap-2">
              <span className="text-base font-bold text-muted-gold-dark sm:text-lg">
                ₹{discountedPrice.toFixed(0)}
              </span>
              {originalPrice > discountedPrice && (
                <span className="text-[11px] text-dark-green/45 line-through sm:text-xs">
                  ₹{originalPrice.toFixed(0)}
                </span>
              )}
            </div>
            <span
              className={`text-[11px] font-semibold ${
                inStock ? "text-deep-green" : "text-red-600"
              }`}
            >
              {inStock ? "In Stock" : "Out of Stock"}
            </span>
          </div>

          <button
            type="button"
            disabled={!inStock}
            onClick={handleAddToCart}
            className="relative z-20 mt-3 flex w-full items-center justify-center gap-1 rounded-full bg-deep-green px-2 py-2.5 text-[11px] font-semibold text-warm-ivory transition-colors hover:bg-deep-green-hover disabled:cursor-not-allowed disabled:opacity-50 sm:gap-2 sm:px-4 sm:text-xs"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>{inStock ? "Add to Cart" : "Out of Stock"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
