"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/components/providers/CartProvider";

export function CartDrawer() {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    subtotalInr,
    shippingInr,
    couponDiscountInr,
    finalTotalInr,
    freeShippingThreshold,
  } = useCart();

  const remainingForFreeShipping = Math.max(
    0,
    freeShippingThreshold - subtotalInr
  );
  const shippingProgress = Math.min(
    100,
    Math.round((subtotalInr / freeShippingThreshold) * 100)
  );

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Cart"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeDrawer}
            className="fixed inset-0 bg-dark-forest/60 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col bg-warm-ivory shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-beige-border bg-deep-forest px-5 py-4 text-warm-ivory">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-muted-gold" />
                <h2 className="font-serif text-lg font-bold">Your Cart</h2>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close cart"
                className="rounded-lg p-1.5 text-warm-ivory/80 transition-colors hover:bg-white/10 hover:text-warm-ivory"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {items.length > 0 && (
              <div className="border-b border-beige-border bg-natural-beige/60 px-5 py-3">
                <p className="text-xs font-medium text-dark-green">
                  {remainingForFreeShipping === 0
                    ? "You unlocked FREE Shipping!"
                    : `Add ₹${remainingForFreeShipping.toFixed(
                        0
                      )} more for FREE Shipping`}
                </p>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-beige-border">
                  <div
                    className="h-full rounded-full bg-deep-green transition-all duration-300"
                    style={{ width: `${shippingProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-natural-beige text-deep-green">
                    <ShoppingBag className="h-7 w-7" />
                  </div>
                  <p className="mt-4 font-serif text-lg font-semibold text-dark-green">
                    Your cart is empty
                  </p>
                  <p className="mt-1 text-sm text-dark-green/70">
                    Explore our homemade millet mixes, malts, and traditional masalas.
                  </p>
                  <Link
                    href="/shop"
                    onClick={closeDrawer}
                    className="mt-6 rounded-full bg-deep-green px-6 py-2.5 text-sm font-semibold text-warm-ivory transition-colors hover:bg-deep-green-hover"
                  >
                    Browse Products
                  </Link>
                </div>
              ) : (
                <ul className="space-y-4">
                  {items.map((item) => (
                    <li
                      key={item.key}
                      className="flex gap-3.5 rounded-xl border border-beige-border bg-card-white p-3.5 shadow-xs"
                    >
                      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-natural-beige">
                        <Image
                          src={item.imageUrl || "/images/dr-milletz-logo.jpg"}
                          alt={item.name}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      </div>

                      <div className="flex flex-1 flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/products/${item.slug}`}
                              onClick={closeDrawer}
                              className="text-sm font-semibold text-dark-green hover:underline"
                            >
                              {item.name}
                            </Link>
                            <p className="text-xs text-dark-green/65">
                              {item.weightLabel}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            aria-label={`Remove ${item.name}`}
                            className="text-dark-green/50 transition-colors hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between">
                          <div className="inline-flex items-center rounded-full border border-beige-border bg-warm-ivory">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.key, item.quantity - 1)
                              }
                              aria-label="Decrease quantity"
                              className="px-2.5 py-1 text-dark-green hover:text-deep-green"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="min-w-6 text-center text-xs font-semibold text-dark-green">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.key, item.quantity + 1)
                              }
                              aria-label="Increase quantity"
                              className="px-2.5 py-1 text-dark-green hover:text-deep-green"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <span className="text-sm font-bold text-muted-gold-dark">
                            ₹{(item.unitPriceInr * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {items.length > 0 && (
              <div className="border-t border-beige-border bg-card-white px-5 py-4">
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-dark-green/80">
                    <span>Subtotal</span>
                    <span>₹{subtotalInr.toFixed(2)}</span>
                  </div>
                  {couponDiscountInr > 0 && (
                    <div className="flex justify-between text-deep-green">
                      <span>Coupon Discount</span>
                      <span>- ₹{couponDiscountInr.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-dark-green/80">
                    <span>Shipping</span>
                    <span>
                      {shippingInr === 0 ? "FREE" : `₹${shippingInr.toFixed(2)}`}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-beige-border pt-2 text-base font-bold text-dark-green">
                    <span>Total</span>
                    <span className="text-muted-gold-dark">
                      ₹{finalTotalInr.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2">
                  <Link
                    href="/checkout"
                    onClick={closeDrawer}
                    className="flex w-full items-center justify-center rounded-full bg-deep-green px-6 py-3 text-sm font-semibold text-warm-ivory transition-colors hover:bg-deep-green-hover"
                  >
                    Proceed to Guest Checkout
                  </Link>
                  <button
                    type="button"
                    onClick={closeDrawer}
                    className="w-full rounded-full border border-beige-border px-6 py-2.5 text-xs font-semibold text-dark-green transition-colors hover:bg-natural-beige/50"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
