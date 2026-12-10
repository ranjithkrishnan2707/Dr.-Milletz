"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, PackageSearch, Truck } from "lucide-react";
import { ORDER_STATUSES, type Order } from "@/types/ecommerce";

interface TrackOrderClientProps {
  initialOrderNumber?: string;
}

export function TrackOrderClient({
  initialOrderNumber = "",
}: TrackOrderClientProps) {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [mobile, setMobile] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setOrder(null);
    setLoading(true);

    try {
      const res = await fetch("/api/orders/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNumber, mobile }),
      });
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setErrorMsg(data.error ?? "Order not found.");
        return;
      }
      setOrder(data.order);
    } catch {
      setErrorMsg("Unable to fetch tracking details right now.");
    } finally {
      setLoading(false);
    }
  }

  const activeStepIndex = order
    ? ORDER_STATUSES.indexOf(order.status)
    : -1;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-natural-beige text-deep-green">
          <PackageSearch className="h-6 w-6" />
        </span>
        <h1 className="mt-3 font-serif text-3xl font-bold text-dark-green sm:text-4xl">
          Track Your Order
        </h1>
        <p className="mt-2 text-sm text-dark-green/75">
          Enter your Dr. Milletz Order ID and registered 10-digit mobile number.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mx-auto mt-8 grid max-w-2xl gap-4 rounded-2xl border border-beige-border bg-card-white p-6 shadow-xs sm:grid-cols-12"
      >
        <div className="sm:col-span-5">
          <label className="text-xs font-semibold uppercase text-dark-green/75">
            Order ID
          </label>
          <input
            type="text"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
            placeholder="DRM-20261128-XXXXXX"
            className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 font-mono text-sm uppercase"
          />
        </div>

        <div className="sm:col-span-5">
          <label className="text-xs font-semibold uppercase text-dark-green/75">
            Mobile Number
          </label>
          <input
            type="tel"
            inputMode="numeric"
            required
            pattern="[0-9]{10}"
            maxLength={10}
            value={mobile}
            onChange={(e) =>
              setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
            }
            placeholder="10-digit mobile number"
            className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div className="flex items-end sm:col-span-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-deep-green px-4 py-2.5 text-sm font-semibold text-warm-ivory hover:bg-deep-green-hover disabled:opacity-60"
          >
            {loading ? "..." : "Track"}
          </button>
        </div>
      </form>

      {errorMsg && (
        <p className="mx-auto mt-4 max-w-2xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-center text-sm text-red-700">
          {errorMsg}
        </p>
      )}

      {order && (
        <div className="mt-8 rounded-2xl border border-beige-border bg-card-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-beige-border pb-4">
            <div>
              <p className="text-xs font-semibold uppercase text-dark-green/60">
                Order ID
              </p>
              <p className="font-mono text-xl font-bold text-dark-green">
                {order.order_number}
              </p>
              <p className="text-xs text-dark-green/65">
                Placed on {new Date(order.created_at).toLocaleString("en-IN")}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-muted-gold/50 bg-muted-gold-soft px-4 py-1.5 text-sm font-bold text-muted-gold-dark">
              <Truck className="h-4 w-4" />
              <span>{order.status}</span>
            </div>
          </div>

          {order.status !== "Cancelled" ? (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-6">
              {ORDER_STATUSES.filter((s) => s !== "Cancelled").map(
                (step, idx) => {
                  const completed = idx <= activeStepIndex;
                  return (
                    <div
                      key={step}
                      className={`rounded-xl border p-3 text-center text-xs font-semibold ${
                        completed
                          ? "border-deep-green bg-deep-green text-warm-ivory"
                          : "border-beige-border bg-warm-ivory/60 text-dark-green/50"
                      }`}
                    >
                      <CheckCircle2 className="mx-auto mb-1 h-4 w-4" />
                      {step}
                    </div>
                  );
                }
              )}
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
              This order has been cancelled. Contact support for assistance.
            </div>
          )}

          <div className="mt-6 rounded-xl border border-beige-border bg-warm-ivory/60 p-4">
            <h2 className="font-serif text-lg font-bold text-dark-green">
              Shipment Tracking
            </h2>
            <p className="mt-2 text-xs font-semibold uppercase text-dark-green/60">
              Tracking Number
            </p>
            {order.tracking_number ? (
              <p className="mt-1 break-all font-mono text-sm font-bold text-dark-green">
                {order.tracking_number}
              </p>
            ) : (
              <p className="mt-1 text-sm text-dark-green/75">
                Tracking number will be available once your order is shipped.
              </p>
            )}
          </div>

          <div className="mt-6 grid gap-6 border-t border-beige-border pt-6 md:grid-cols-2">
            <div>
              <h2 className="font-serif text-lg font-bold text-dark-green">
                Delivery Address
              </h2>
              <p className="mt-2 text-sm text-dark-green/80">
                {order.customer_name} • {order.customer_mobile}
              </p>
              <p className="mt-1 text-sm text-dark-green/75">
                {[
                  order.house_flat,
                  order.street,
                  order.area,
                  order.address_line,
                  order.city,
                  order.district,
                  order.state,
                  order.pin_code,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>

            <div>
              <h2 className="font-serif text-lg font-bold text-dark-green">
                Ordered Items
              </h2>
              <ul className="mt-2 space-y-1.5 text-sm text-dark-green/80">
                {(order.items ?? []).map((item) => (
                  <li key={item.id} className="flex justify-between">
                    <span>
                      {item.quantity} × {item.item_name}{" "}
                      {item.weight_label ? `(${item.weight_label})` : ""}
                    </span>
                    <span className="font-semibold text-muted-gold-dark">
                      ₹{Number(item.line_total_inr).toFixed(2)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex justify-between border-t border-natural-beige pt-2 font-bold text-dark-green">
                <span>Total Amount</span>
                <span className="text-muted-gold-dark">
                  ₹{Number(order.total_inr).toFixed(2)}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-dark-green/70">
                Payment:{" "}
                {order.payment_method === "razorpay"
                  ? "Online (Razorpay)"
                  : "Cash on Delivery"}{" "}
                •{" "}
                <span className="font-semibold capitalize">
                  {order.payment_status}
                </span>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
