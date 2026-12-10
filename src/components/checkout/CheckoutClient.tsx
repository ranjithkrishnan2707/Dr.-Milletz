"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import Script from "next/script";
import { useRouter } from "next/navigation";
import {
  Banknote,
  CreditCard,
  LocateFixed,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
} from "lucide-react";
import { useCart } from "@/components/providers/CartProvider";

interface RazorpayPaymentSuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayPaymentFailedResponse {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  handler: (response: RazorpayPaymentSuccessResponse) => void | Promise<void>;
  modal?: {
    ondismiss?: () => void;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: "payment.failed",
    handler: (response: RazorpayPaymentFailedResponse) => void
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

interface CheckoutClientProps {
  razorpayEnabled: boolean;
  brandName?: string;
}

export function CheckoutClient({
  razorpayEnabled,
  brandName = "Dr. Milletz",
}: CheckoutClientProps) {
  const router = useRouter();
  const {
    items,
    subtotalInr,
    shippingInr,
    couponCode,
    couponDiscountInr,
    finalTotalInr,
    updateQuantity,
    removeItem,
    setCoupon,
    clearCart,
  } = useCart();

  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [houseFlat, setHouseFlat] = useState("");
  const [street, setStreet] = useState("");
  const [area, setArea] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [stateName, setStateName] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [orderNotes, setOrderNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "cod">(
    razorpayEnabled ? "razorpay" : "cod"
  );
  const [razorpayScriptReady, setRazorpayScriptReady] = useState(
    () => typeof window !== "undefined" && Boolean(window.Razorpay)
  );
  const [razorpayScriptFailed, setRazorpayScriptFailed] = useState(false);

  const [couponInput, setCouponInput] = useState(couponCode ?? "");
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationMsg, setLocationMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleUseCurrentLocation() {
    setLocationMsg(null);
    if (!("geolocation" in navigator)) {
      setLocationMsg("Geolocation is not supported by your browser.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const lat = pos.coords.latitude;
          const lon = pos.coords.longitude;
          setLatitude(lat);
          setLongitude(lon);

          const res = await fetch(
            `/api/geocode?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
          );
          const data = (await res.json()) as {
            addressLine?: string;
            houseFlat?: string;
            street?: string;
            area?: string;
            city?: string;
            district?: string;
            state?: string;
            pinCode?: string;
            error?: string;
          };

          if (!res.ok) {
            setLocationMsg(
              data.error ?? "Could not resolve address automatically. Please enter manually."
            );
            return;
          }

          if (data.houseFlat) setHouseFlat(data.houseFlat);
          if (data.street) setStreet(data.street);
          if (data.area) setArea(data.area);
          if (data.addressLine) setAddressLine(data.addressLine);
          if (data.city) setCity(data.city);
          if (data.district) setDistrict(data.district);
          if (data.state) setStateName(data.state);
          if (data.pinCode) setPinCode(data.pinCode);

          setLocationMsg(
            "Location detected and address fields updated. You may edit any field manually."
          );
        } catch {
          setLocationMsg("Location lookup failed. You can enter your address manually.");
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setLocationMsg(
          "Location permission declined or unavailable. Please fill in your address below."
        );
      },
      { enableHighAccuracy: true, timeout: 10_000 }
    );
  }

  async function handleApplyCoupon() {
    setCouponFeedback(null);
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCoupon(null, 0);
      return;
    }

    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotalInr }),
      });
      const data = (await res.json()) as {
        valid?: boolean;
        code?: string;
        discountInr?: number;
        error?: string;
      };

      if (!res.ok || !data.valid) {
        setCoupon(null, 0);
        setCouponFeedback(data.error ?? "Invalid coupon code");
        return;
      }

      setCoupon(data.code ?? code, data.discountInr ?? 0);
      setCouponFeedback(
        `Coupon ${data.code} applied: -₹${Number(data.discountInr ?? 0).toFixed(2)}`
      );
    } catch {
      setCouponFeedback("Unable to validate coupon right now.");
    }
  }

  function buildOrderPayload() {
    return {
      customerName,
      customerMobile,
      customerEmail,
      addressLine:
        addressLine.trim() ||
        [houseFlat, street, area].filter(Boolean).join(", "),
      houseFlat,
      street,
      area,
      city,
      district,
      state: stateName,
      pinCode,
      latitude,
      longitude,
      orderNotes,
      couponCode,
      items: items.map((item) => ({
        itemType: item.itemType,
        productId: item.productId,
        variantId: item.variantId,
        comboId: item.comboId,
        quantity: item.quantity,
      })),
    };
  }

  async function submitCodOrder() {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildOrderPayload()),
    });

    const data = (await res.json()) as {
      orderNumber?: string;
      error?: string;
    };

    if (!res.ok || !data.orderNumber) {
      setErrorMsg(data.error ?? "Could not place order. Please try again.");
      return;
    }

    clearCart();
    router.push(`/order-confirmation/${encodeURIComponent(data.orderNumber)}`);
  }

  async function submitRazorpayOrder() {
    if (!razorpayEnabled) {
      setErrorMsg(
        "Razorpay is not configured yet. Please select Cash on Delivery."
      );
      return;
    }

    const RazorpayConstructor =
      typeof window !== "undefined" ? window.Razorpay : undefined;
    if (!RazorpayConstructor || razorpayScriptFailed) {
      setErrorMsg(
        razorpayScriptFailed
          ? "Could not load Razorpay checkout script. Check your connection or choose Cash on Delivery."
          : "Razorpay checkout is still loading. Please try again in a second."
      );
      return;
    }

    const res = await fetch("/api/payments/razorpay/order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildOrderPayload()),
    });

    const data = (await res.json()) as {
      keyId?: string;
      razorpayOrderId?: string;
      amountPaise?: number;
      currency?: string;
      error?: string;
    };

    if (
      !res.ok ||
      !data.keyId ||
      !data.razorpayOrderId ||
      typeof data.amountPaise !== "number"
    ) {
      setErrorMsg(
        data.error ?? "Could not start Razorpay payment. Please try again."
      );
      return;
    }

    const rzp = new RazorpayConstructor({
      key: data.keyId,
      amount: data.amountPaise,
      currency: data.currency ?? "INR",
      name: brandName,
      description: `Order payment (${items.length} item${items.length > 1 ? "s" : ""})`,
      order_id: data.razorpayOrderId,
      prefill: {
        name: customerName.trim(),
        ...(customerEmail.trim() ? { email: customerEmail.trim() } : {}),
        contact: customerMobile.trim(),
      },
      theme: {
        color: "#1B3B2B",
      },
      handler: async (paymentResponse) => {
        setVerifyingPayment(true);
        setErrorMsg(null);
        try {
          const verifyRes = await fetch("/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(paymentResponse),
          });
          const verifyData = (await verifyRes.json()) as {
            ok?: boolean;
            orderNumber?: string;
            error?: string;
          };

          if (!verifyRes.ok || !verifyData.orderNumber) {
            setErrorMsg(
              verifyData.error ??
                `Payment received (${paymentResponse.razorpay_payment_id}), but verification failed. Please contact support.`
            );
            return;
          }

          clearCart();
          router.push(
            `/order-confirmation/${encodeURIComponent(verifyData.orderNumber)}`
          );
        } catch {
          setErrorMsg(
            `Payment received (${paymentResponse.razorpay_payment_id}), but we could not verify it due to a network error. Please contact support.`
          );
        } finally {
          setVerifyingPayment(false);
          setSubmitting(false);
        }
      },
      modal: {
        ondismiss: () => {
          setSubmitting(false);
          setErrorMsg(
            "Payment window was closed before completion. You can try again or choose Cash on Delivery."
          );
        },
      },
    });

    rzp.on("payment.failed", (failedEvent) => {
      setSubmitting(false);
      setErrorMsg(
        failedEvent.error?.description ??
          "Payment failed. Please try again or use another payment method."
      );
    });

    rzp.open();
  }

  async function handlePlaceOrder(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (items.length === 0) {
      setErrorMsg("Your cart is empty.");
      return;
    }

    setSubmitting(true);
    try {
      if (paymentMethod === "razorpay") {
        await submitRazorpayOrder();
      } else {
        await submitCodOrder();
        setSubmitting(false);
      }
    } catch {
      setErrorMsg("Network error while placing order. Please try again.");
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-natural-beige text-deep-green">
          <ShoppingBag className="h-7 w-7" />
        </span>
        <h1 className="mt-4 font-serif text-3xl font-bold text-dark-green">
          Your Cart is Empty
        </h1>
        <p className="mt-2 text-sm text-dark-green/75">
          Add wholesome millet or health mix products before checking out.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-full bg-deep-green px-7 py-3 text-sm font-semibold text-warm-ivory hover:bg-deep-green-hover"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-10 lg:px-8">
      {razorpayEnabled && (
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
          onLoad={() => setRazorpayScriptReady(true)}
          onError={() => setRazorpayScriptFailed(true)}
        />
      )}
      <div className="mb-8 border-b border-beige-border pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
          No Login Required • Guest Checkout
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-dark-green">
          Checkout
        </h1>
      </div>

      <form
        onSubmit={handlePlaceOrder}
        className="grid gap-8 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-7">
          {/* Contact Info */}
          <section className="rounded-2xl border border-beige-border bg-card-white p-4 sm:p-6">
            <h2 className="font-serif text-xl font-bold text-dark-green">
              1. Contact Information
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  pattern="[0-9]{10}"
                  maxLength={10}
                  value={customerMobile}
                  onChange={(e) =>
                    setCustomerMobile(
                      e.target.value.replace(/\D/g, "").slice(0, 10)
                    )
                  }
                  placeholder="10-digit mobile number"
                  className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  Email Address (Optional)
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com (optional)"
                  className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </section>

          {/* Delivery Address */}
          <section className="rounded-2xl border border-beige-border bg-card-white p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-xl font-bold text-dark-green">
                2. Delivery Address
              </h2>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locating}
                className="inline-flex items-center gap-2 rounded-full border border-deep-green bg-natural-beige/70 px-4 py-2 text-xs font-semibold text-deep-green transition-colors hover:bg-deep-green hover:text-warm-ivory disabled:opacity-50"
              >
                <LocateFixed className="h-4 w-4" />
                <span>
                  {locating ? "Detecting Location..." : "Use Current Location"}
                </span>
              </button>
            </div>

            {locationMsg && (
              <p className="mt-3 rounded-xl border border-muted-gold/45 bg-muted-gold-soft px-3.5 py-2 text-xs text-muted-gold-dark">
                {locationMsg}
              </p>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  Full Address *
                </label>
                <input
                  type="text"
                  required
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="House/Flat, Street, Landmark"
                  className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  House / Flat No.
                </label>
                <input
                  type="text"
                  value={houseFlat}
                  onChange={(e) => setHouseFlat(e.target.value)}
                  placeholder="e.g. 12B / Flat 4"
                  className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  Street
                </label>
                <input
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Street / Road name"
                  className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  Area / Locality
                </label>
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="Area / Colony"
                  className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  District
                </label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="District"
                  className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  State *
                </label>
                <input
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="State"
                  className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  PIN Code *
                </label>
                <input
                  type="text"
                  required
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) =>
                    setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="6-digit PIN code"
                  className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold uppercase text-dark-green/75">
                  Order Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Delivery landmark or instructions"
                  className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-5">
          <div className="rounded-2xl border border-beige-border bg-card-white p-4 shadow-sm sm:p-6 lg:sticky lg:top-24">
            <h2 className="font-serif text-xl font-bold text-dark-green">
              Order Summary
            </h2>

            <ul className="mt-4 divide-y divide-natural-beige">
              {items.map((item) => (
                <li key={item.key} className="flex gap-3 py-3">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-natural-beige">
                    <Image
                      src={item.imageUrl || "/images/dr-milletz-logo.jpg"}
                      alt={item.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-dark-green">
                      {item.name}
                    </p>
                    <p className="text-xs text-dark-green/65">
                      {item.weightLabel}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.key, item.quantity - 1)
                        }
                        className="rounded border border-beige-border p-0.5"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-xs font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.key, item.quantity + 1)
                        }
                        className="rounded border border-beige-border p-0.5"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        className="ml-2 text-dark-green/50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-muted-gold-dark">
                    ₹{(item.unitPriceInr * item.quantity).toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>

            {/* Coupon */}
            <div className="mt-4 border-t border-beige-border pt-4">
              <label className="text-xs font-semibold uppercase text-dark-green/75">
                Coupon Code
              </label>
              <div className="mt-1.5 flex gap-2">
                <div className="relative flex-1">
                  <Tag className="absolute left-3 top-2.5 h-4 w-4 text-muted-gold-dark" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="e.g. MILLETZ10"
                    className="w-full rounded-xl border border-beige-border bg-warm-ivory/40 py-2 pl-9 pr-3 text-sm uppercase"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="rounded-xl bg-natural-beige px-4 py-2 text-xs font-bold text-dark-green hover:bg-muted-gold/30"
                >
                  Apply
                </button>
              </div>
              {couponFeedback && (
                <p className="mt-1.5 text-xs font-medium text-deep-green">
                  {couponFeedback}
                </p>
              )}
            </div>

            {/* Totals */}
            <div className="mt-4 space-y-2 border-t border-beige-border pt-4 text-sm">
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
              <div className="flex justify-between border-t border-beige-border pt-3 text-lg font-bold text-dark-green">
                <span>Final Amount</span>
                <span className="text-muted-gold-dark">
                  ₹{finalTotalInr.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-beige-border pt-4">
              <p className="text-xs font-semibold uppercase text-dark-green/75">
                Payment Method
              </p>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs transition-colors ${
                  paymentMethod === "razorpay"
                    ? "border-deep-green bg-natural-beige/60"
                    : "border-beige-border bg-warm-ivory/40"
                } ${!razorpayEnabled ? "cursor-not-allowed opacity-60" : ""}`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="razorpay"
                  disabled={!razorpayEnabled || submitting || verifyingPayment}
                  checked={paymentMethod === "razorpay"}
                  onChange={() => setPaymentMethod("razorpay")}
                  className="mt-0.5 accent-deep-green"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5 font-semibold text-dark-green">
                    <CreditCard className="h-3.5 w-3.5 text-deep-green" />
                    <span>Pay Online (Razorpay)</span>
                  </div>
                  <p className="mt-0.5 text-dark-green/70">
                    {razorpayEnabled
                      ? "UPI, Credit/Debit Cards, NetBanking & Wallets — instant confirmation."
                      : "Unavailable until RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET are configured."}
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs transition-colors ${
                  paymentMethod === "cod"
                    ? "border-deep-green bg-natural-beige/60"
                    : "border-beige-border bg-warm-ivory/40"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  disabled={submitting || verifyingPayment}
                  checked={paymentMethod === "cod"}
                  onChange={() => setPaymentMethod("cod")}
                  className="mt-0.5 accent-deep-green"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5 font-semibold text-dark-green">
                    <Banknote className="h-3.5 w-3.5 text-deep-green" />
                    <span>Cash on Delivery (COD)</span>
                  </div>
                  <p className="mt-0.5 text-dark-green/70">
                    Pay in cash or UPI upon delivery.
                  </p>
                </div>
              </label>
            </div>

            {errorMsg && (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={
                submitting ||
                verifyingPayment ||
                (paymentMethod === "razorpay" &&
                  razorpayEnabled &&
                  !razorpayScriptReady &&
                  !razorpayScriptFailed)
              }
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-deep-green px-6 py-3.5 text-sm font-semibold text-warm-ivory transition-colors hover:bg-deep-green-hover disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              <span>
                {verifyingPayment
                  ? "Verifying Payment..."
                  : submitting
                    ? paymentMethod === "razorpay"
                      ? "Opening Razorpay..."
                      : "Placing Order..."
                    : paymentMethod === "razorpay"
                      ? `Pay ₹${finalTotalInr.toFixed(2)} with Razorpay`
                      : "Place Cash on Delivery Order"}
              </span>
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}
