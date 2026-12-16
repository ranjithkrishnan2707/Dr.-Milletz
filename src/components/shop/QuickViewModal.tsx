"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ShoppingBag, Star, X } from "lucide-react";
import { useCart } from "@/components/providers/CartProvider";
import { formatCategoryName } from "@/lib/format-category-name";
import type { Product, ProductVariant } from "@/types/ecommerce";

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export function QuickViewModal({ product, onClose }: QuickViewModalProps) {
  const { addItem } = useCart();
  const [selectedVariant, setSelectedVariant] = useState<
    ProductVariant | undefined
  >(undefined);

  if (!product) return null;

  const activeVariant =
    selectedVariant && selectedVariant.product_id === product.id
      ? selectedVariant
      : product.variants.find((v) => v.is_default) ?? product.variants[0];

  const imageSrc = product.images[0] || "/images/dr-milletz-logo.png";
  const inStock = (activeVariant?.stock_qty ?? 0) > 0;

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-dark-forest/65 backdrop-blur-xs"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          className="relative z-10 grid max-h-[calc(100vh-1.5rem)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-beige-border bg-card-white shadow-2xl sm:max-h-[calc(100vh-2rem)] sm:grid-cols-2 sm:overflow-hidden"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick view"
            className="absolute right-3 top-3 z-20 rounded-full bg-card-white/90 p-1.5 text-dark-green shadow-xs hover:bg-natural-beige"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="relative aspect-[4/5] bg-natural-beige">
            <Image
              src={imageSrc}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 100vw, 350px"
              className="object-cover"
            />
          </div>

          <div className="flex flex-col justify-between p-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-gold-dark">
                {product.category
                  ? formatCategoryName(product.category.name)
                  : "Dr. Milletz"}
              </p>
              <h3 className="mt-1 font-serif text-2xl font-bold text-dark-green">
                {product.name}
              </h3>

              <div className="mt-2 flex items-center gap-2 text-xs text-dark-green/75">
                <Star
                  className="h-4 w-4 text-muted-gold"
                  fill="currentColor"
                />
                <span>
                  {product.avg_rating > 0
                    ? product.avg_rating.toFixed(1)
                    : "5.0"}{" "}
                  ({product.review_count} reviews)
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-dark-green/80">
                {product.short_description}
              </p>

              {product.variants.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-dark-green/70">
                    Select Weight
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {product.variants.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariant(v)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                          activeVariant?.id === v.id
                            ? "border-deep-green bg-deep-green text-warm-ivory"
                            : "border-beige-border bg-warm-ivory text-dark-green"
                        }`}
                      >
                        {v.weight_label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-beige-border pt-4">
              <div className="flex items-baseline gap-2.5">
                <span className="text-2xl font-bold text-muted-gold-dark">
                  Offer ₹
                  {Number(activeVariant?.discounted_price_inr ?? 0).toFixed(0)}
                </span>
                {activeVariant &&
                  activeVariant.original_price_inr >
                    activeVariant.discounted_price_inr && (
                    <span className="text-sm text-dark-green/55">
                      MRP{" "}
                      <span className="line-through">
                        ₹{Number(activeVariant.original_price_inr).toFixed(0)}
                      </span>
                    </span>
                  )}
              </div>

              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  disabled={!inStock || !activeVariant}
                  onClick={() => {
                    if (!activeVariant) return;
                    addItem({
                      key: `product:${product.id}:${activeVariant.id}`,
                      itemType: "product",
                      productId: product.id,
                      variantId: activeVariant.id,
                      slug: product.slug,
                      name: product.name,
                      weightLabel: activeVariant.weight_label,
                      imageUrl: imageSrc,
                      originalPriceInr: activeVariant.original_price_inr,
                      unitPriceInr: activeVariant.discounted_price_inr,
                      maxStock: activeVariant.stock_qty,
                    });
                    onClose();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-deep-green px-5 py-2.5 text-sm font-semibold text-warm-ivory hover:bg-deep-green-hover disabled:opacity-50"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>{inStock ? "Add to Cart" : "Out of Stock"}</span>
                </button>

                <Link
                  href={`/products/${product.slug}`}
                  onClick={onClose}
                  className="text-center text-xs font-semibold text-deep-green underline underline-offset-4 hover:text-dark-green"
                >
                  View Full Product Details →
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
