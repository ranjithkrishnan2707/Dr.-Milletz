"use client";

import { useState, useEffect, useCallback } from "react";
import { Download, Search } from "lucide-react";
import { ORDER_STATUSES, type Order, type OrderStatus } from "@/types/ecommerce";

export function AdminOrdersPanel() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [savingTracking, setSavingTracking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);

      const res = await fetch(`/api/admin/orders?${params.toString()}`);
      const data = (await res.json()) as { orders?: Order[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "Unable to load orders.");
      }
      setOrders(data.orders ?? []);
      setLoadError(null);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : "Unable to load orders."
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, fromDate, toDate]);

  useEffect(() => {
    void Promise.resolve().then(loadOrders);
  }, [loadOrders]);

  async function handleStatusChange(orderId: string, nextStatus: OrderStatus) {
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        setMessage(`Order updated to ${nextStatus}`);
        await loadOrders();
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error ?? "Failed to update order status");
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Failed to update order status"
      );
    }
  }

  async function handleTrackingNumberSave() {
    if (!selectedOrder) return;

    const orderId = selectedOrder.id;
    setMessage(null);
    setSavingTracking(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tracking_number: trackingNumber }),
      });
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        throw new Error(data.error ?? "Failed to save tracking number.");
      }

      const updatedOrder = data.order;
      const savedTrackingNumber = updatedOrder.tracking_number ?? null;
      setSelectedOrder((current) =>
        current?.id === orderId
          ? {
              ...current,
              tracking_number: savedTrackingNumber,
              status: updatedOrder.status,
            }
          : current
      );
      setOrders((current) =>
        current.map((order) =>
          order.id === orderId
            ? {
                ...order,
                tracking_number: savedTrackingNumber,
                status: updatedOrder.status,
              }
            : order
        )
      );
      setTrackingNumber(savedTrackingNumber ?? "");
      setMessage(
        savedTrackingNumber
          ? "Tracking number saved."
          : "Tracking number cleared."
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Failed to save tracking number."
      );
    } finally {
      setSavingTracking(false);
    }
  }

  function toggleOrderDetails(order: Order) {
    const nextOrder = selectedOrder?.id === order.id ? null : order;
    setSelectedOrder(nextOrder);
    setTrackingNumber(nextOrder?.tracking_number ?? "");
  }

  const exportParams = new URLSearchParams({ type: "orders" });
  if (statusFilter !== "all") exportParams.set("status", statusFilter);
  if (fromDate) exportParams.set("from", fromDate);
  if (toDate) exportParams.set("to", toDate);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-beige-border bg-card-white p-4">
        <div className="grid flex-1 gap-3 sm:grid-cols-4">
          <div>
            <label className="text-[11px] font-semibold uppercase text-dark-green/70">
              Search
            </label>
            <div className="relative mt-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-dark-green/45" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Order ID, name, mobile..."
                className="w-full rounded-xl border border-beige-border bg-warm-ivory/40 py-2 pl-9 pr-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase text-dark-green/70">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3 py-2 text-sm"
            >
              <option value="all">All Statuses</option>
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase text-dark-green/70">
              From Date
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="text-[11px] font-semibold uppercase text-dark-green/70">
              To Date
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <a
          href={`/api/export/excel?${exportParams.toString()}`}
          className="inline-flex items-center gap-2 rounded-full bg-deep-green px-5 py-2.5 text-xs font-semibold text-warm-ivory hover:bg-deep-green-hover"
        >
          <Download className="h-4 w-4" />
          <span>Export Filtered Excel</span>
        </a>
      </div>

      {message && (
        <p className="rounded-xl border border-muted-gold/50 bg-muted-gold-soft px-4 py-2 text-xs font-semibold text-muted-gold-dark">
          {message}
        </p>
      )}
      {loadError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          <p>{loadError}</p>
          <button
            type="button"
            onClick={loadOrders}
            disabled={loading}
            className="mt-2 font-semibold underline disabled:opacity-50"
          >
            {loading ? "Retrying..." : "Try Again"}
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-beige-border bg-card-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-beige-border bg-natural-beige/70 text-xs uppercase text-dark-green">
            <tr>
              <th className="px-4 py-3">Order ID</th>
              <th className="px-4 py-3">Tracking No.</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Excel Sync</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-natural-beige">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-dark-green/60">
                  Loading orders...
                </td>
              </tr>
            ) : loadError ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-red-700">
                  Could not load orders.
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-dark-green/60">
                  No orders matched your filters.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} className="hover:bg-warm-ivory/40">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-dark-green">
                    {order.order_number}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-dark-green/75">
                    {order.tracking_number || "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-dark-green/75">
                    {new Date(order.created_at).toLocaleDateString("en-IN")}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-dark-green">
                      {order.customer_name}
                    </p>
                    <p className="text-xs text-dark-green/65">
                      {order.customer_mobile} • {order.city}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-bold text-muted-gold-dark">
                    <p>₹{Number(order.total_inr).toFixed(2)}</p>
                    <p className="text-[11px] font-medium text-dark-green/65">
                      {order.payment_method === "razorpay" ? "Razorpay" : "COD"} •{" "}
                      <span
                        className={
                          order.payment_status === "paid"
                            ? "font-semibold text-green-700"
                            : "text-amber-700"
                        }
                      >
                        {order.payment_status}
                      </span>
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        order.excel_sync_status === "synced"
                          ? "bg-green-100 text-green-800"
                          : order.excel_sync_status === "failed"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {order.excel_sync_status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={order.status}
                      onChange={(e) =>
                        handleStatusChange(
                          order.id,
                          e.target.value as OrderStatus
                        )
                      }
                      className="rounded-lg border border-beige-border bg-warm-ivory px-2.5 py-1 text-xs font-semibold"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleOrderDetails(order)}
                      className="text-xs font-semibold text-deep-green underline"
                    >
                      {selectedOrder?.id === order.id ? "Hide" : "View"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <div className="rounded-2xl border border-beige-border bg-card-white p-5">
          <h3 className="font-serif text-lg font-bold text-dark-green">
            Order {selectedOrder.order_number} Details
          </h3>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void handleTrackingNumberSave();
            }}
            className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end"
          >
            <div>
              <label
                htmlFor={`tracking-number-${selectedOrder.id}`}
                className="text-xs font-semibold uppercase text-dark-green/75"
              >
                Carrier Tracking Number
              </label>
              <input
                id={`tracking-number-${selectedOrder.id}`}
                type="text"
                maxLength={120}
                value={trackingNumber}
                onChange={(event) => setTrackingNumber(event.target.value)}
                placeholder="Enter carrier tracking number"
                className="mt-1 w-full rounded-xl border border-beige-border bg-warm-ivory/40 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingTracking}
              className="rounded-full bg-deep-green px-5 py-2.5 text-xs font-semibold text-warm-ivory hover:bg-deep-green-hover disabled:opacity-50"
            >
              {savingTracking ? "Saving..." : "Save Tracking Number"}
            </button>
          </form>
          <div className="mt-3 grid gap-4 text-sm md:grid-cols-2">
            <div>
              <p className="font-semibold">Customer &amp; Address</p>
              <p className="text-dark-green/80">
                {selectedOrder.customer_name} (
                {[selectedOrder.customer_email, selectedOrder.customer_mobile]
                  .filter(Boolean)
                  .join(", ")}
                )
              </p>
              <p className="mt-1 text-dark-green/75">
                {[
                  selectedOrder.house_flat,
                  selectedOrder.street,
                  selectedOrder.area,
                  selectedOrder.address_line,
                  selectedOrder.city,
                  selectedOrder.district,
                  selectedOrder.state,
                  selectedOrder.pin_code,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              {selectedOrder.order_notes && (
                <p className="mt-1 text-xs italic text-dark-green/70">
                  Note: {selectedOrder.order_notes}
                </p>
              )}
            </div>

            <div>
              <p className="font-semibold">Items &amp; Breakdown</p>
              <ul className="mt-1 space-y-1 text-dark-green/80">
                {(selectedOrder.items ?? []).map((it) => (
                  <li key={it.id} className="flex justify-between">
                    <span>
                      {it.quantity} × {it.item_name} ({it.weight_label})
                    </span>
                    <span>₹{Number(it.line_total_inr).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-dark-green/70">
                Subtotal: ₹{Number(selectedOrder.subtotal_inr).toFixed(2)} |
                Discount: -₹{Number(selectedOrder.discount_inr).toFixed(2)} |
                Shipping: ₹{Number(selectedOrder.shipping_inr).toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-dark-green/75">
                Payment:{" "}
                <strong className="uppercase">
                  {selectedOrder.payment_method === "razorpay"
                    ? "Razorpay"
                    : "Cash on Delivery"}
                </strong>{" "}
                ({selectedOrder.payment_status})
                {selectedOrder.razorpay_payment_id && (
                  <span className="ml-1 font-mono">
                    • {selectedOrder.razorpay_payment_id}
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
