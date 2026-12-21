"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  FileSpreadsheet,
  FileText,
  LogOut,
  RefreshCw,
  Settings,
  ShoppingCart,
  Sliders,
} from "lucide-react";
import { AdminOrdersPanel } from "@/components/admin/AdminOrdersPanel";
import { AdminProductsPanel } from "@/components/admin/AdminProductsPanel";
import { AdminCatalogToolsPanel } from "@/components/admin/AdminCatalogToolsPanel";
import { AdminSettingsPanel } from "@/components/admin/AdminSettingsPanel";
import { AdminPoliciesPanel } from "@/components/admin/AdminPoliciesPanel";
import { AdminCredentialsPanel } from "@/components/admin/AdminCredentialsPanel";
import type { AuditLog, SyncJob } from "@/types/ecommerce";

interface OverviewResponse {
  kpis: {
    totalOrders: number;
    todaysOrders: number;
    totalSalesInr: number;
    pendingOrders: number;
    completedOrders: number;
    totalProducts: number;
    lowStockCount: number;
  };
  lowStockVariants: {
    id: string;
    weight_label: string;
    stock_qty: number;
    products: { name: string; sku: string } | null;
  }[];
  syncJobs: SyncJob[];
  auditLogs: AuditLog[];
}

type AdminTab =
  | "overview"
  | "orders"
  | "products"
  | "catalog"
  | "policies"
  | "settings";

export function AdminDashboardClient({ adminEmail }: { adminEmail: string }) {
  const router = useRouter();
  const [currentAdminEmail, setCurrentAdminEmail] = useState(adminEmail);
  const [tab, setTab] = useState<AdminTab>("overview");
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [retryingSync, setRetryingSync] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview");
      const data = (await res.json()) as OverviewResponse;
      if (!res.ok) {
        throw new Error(
          "error" in data && typeof data.error === "string"
            ? data.error
            : "Unable to load the admin dashboard."
        );
      }
      setOverview(data);
      setOverviewError(null);
    } catch (error) {
      setOverviewError(
        error instanceof Error
          ? error.message
          : "Unable to load the admin dashboard."
      );
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === "overview") {
      void Promise.resolve().then(loadOverview);
    }
  }, [tab, loadOverview]);

  async function handleLoadOverview() {
    setOverviewLoading(true);
    await loadOverview();
  }

  async function handleRetrySync() {
    setSyncMsg(null);
    setRetryingSync(true);
    try {
      const res = await fetch("/api/admin/sync", { method: "POST" });
      const data = (await res.json()) as {
        processed?: number;
        succeeded?: number;
        failed?: number;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error ?? "Unable to retry sync jobs.");
      }
      setSyncMsg(
        `Processed ${data.processed ?? 0} job(s): ${data.succeeded ?? 0} succeeded, ${data.failed ?? 0} failed.`
      );
      await loadOverview();
    } catch (error) {
      setSyncMsg(
        error instanceof Error ? error.message : "Unable to retry sync jobs."
      );
    } finally {
      setRetryingSync(false);
    }
  }

  async function handleSignOut() {
    setSignOutError(null);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        throw new Error("Unable to sign out. Please try again.");
      }
      router.push("/login");
      router.refresh();
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : "Unable to sign out."
      );
    }
  }

  const tabs: { id: AdminTab; label: string; icon: typeof BarChart3 }[] = [
    { id: "overview", label: "Dashboard", icon: BarChart3 },
    { id: "orders", label: "Orders", icon: ShoppingCart },
    { id: "products", label: "Products & Inventory", icon: Boxes },
    { id: "catalog", label: "Catalog & Promotions", icon: Sliders },
    { id: "policies", label: "Store Policies", icon: FileText },
    { id: "settings", label: "Store Settings", icon: Settings },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-beige-border pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
            Dr. Milletz Admin Console
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-dark-green">
            Store Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-dark-green/75">
            Manage customer orders, products, inventory, and store settings.
          </p>
          <p className="mt-1 text-xs text-dark-green/70">
            Signed in as {currentAdminEmail}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href="/api/export/excel?type=orders"
            className="inline-flex items-center gap-2 rounded-full bg-deep-green px-4 py-2 text-xs font-semibold text-warm-ivory hover:bg-deep-green-hover"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Export Orders (.xlsx)</span>
          </a>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-full border border-beige-border bg-card-white px-4 py-2 text-xs font-semibold text-dark-green hover:bg-natural-beige"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
      {signOutError && (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs text-red-700">
          {signOutError}
        </p>
      )}

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "bg-deep-forest text-warm-ivory"
                  : "border border-beige-border bg-card-white text-dark-green hover:bg-natural-beige/70"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {tab === "overview" && (
          <div className="space-y-6">
            {overviewError && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                <p>{overviewError}</p>
                <button
                  type="button"
                  onClick={handleLoadOverview}
                  disabled={overviewLoading}
                  className="mt-2 font-semibold underline disabled:opacity-50"
                >
                  {overviewLoading ? "Retrying..." : "Try Again"}
                </button>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard
                label="Total Orders"
                value={String(overview?.kpis.totalOrders ?? 0)}
              />
              <KpiCard
                label="Today's Orders"
                value={String(overview?.kpis.todaysOrders ?? 0)}
              />
              <KpiCard
                label="Total Sales"
                value={`₹${Number(overview?.kpis.totalSalesInr ?? 0).toFixed(2)}`}
                highlight
              />
              <KpiCard
                label="Pending / Completed"
                value={`${overview?.kpis.pendingOrders ?? 0} / ${
                  overview?.kpis.completedOrders ?? 0
                }`}
              />
              <KpiCard
                label="Total Products"
                value={String(overview?.kpis.totalProducts ?? 0)}
              />
              <KpiCard
                label="Low-Stock Variants (≤15)"
                value={String(overview?.kpis.lowStockCount ?? 0)}
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-beige-border bg-card-white p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-lg font-bold text-dark-green">
                    Excel / Spreadsheet Sync Queue
                  </h2>
                  <button
                    type="button"
                    onClick={handleRetrySync}
                    disabled={retryingSync}
                    className="inline-flex items-center gap-1.5 rounded-full bg-natural-beige px-3 py-1.5 text-xs font-semibold text-dark-green hover:bg-muted-gold/30"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>{retryingSync ? "Retrying..." : "Run Retry Queue"}</span>
                  </button>
                </div>
                {syncMsg && (
                  <p className="mt-2 text-xs font-semibold text-deep-green">
                    {syncMsg}
                  </p>
                )}
                <ul className="mt-3 divide-y divide-natural-beige text-xs">
                  {(overview?.syncJobs ?? []).slice(0, 8).map((job) => (
                    <li key={job.id} className="flex justify-between py-2">
                      <span>
                        {job.job_type} (Attempts: {job.attempts})
                      </span>
                      <span className="font-semibold">{job.status}</span>
                    </li>
                  ))}
                  {(overview?.syncJobs ?? []).length === 0 && (
                    <li className="py-4 text-dark-green/60">
                      No sync jobs recorded yet.
                    </li>
                  )}
                </ul>
              </section>

              <section className="rounded-2xl border border-beige-border bg-card-white p-5">
                <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-dark-green">
                  <AlertTriangle className="h-4 w-4 text-muted-gold-dark" />
                  <span>Low-Stock Variants &amp; Audit Trail</span>
                </h2>
                <ul className="mt-3 divide-y divide-natural-beige text-xs">
                  {(overview?.lowStockVariants ?? []).map((v) => (
                    <li key={v.id} className="flex justify-between py-2">
                      <span>
                        {v.products?.name ?? "Product"} ({v.weight_label})
                      </span>
                      <span className="font-bold text-red-700">
                        {v.stock_qty} left
                      </span>
                    </li>
                  ))}
                  {(overview?.lowStockVariants ?? []).length === 0 && (
                    <li className="py-4 text-dark-green/60">
                      All active variants have healthy stock levels.
                    </li>
                  )}
                </ul>

                {(overview?.auditLogs ?? []).length > 0 && (
                  <div className="mt-4 border-t border-beige-border pt-3">
                    <p className="text-xs font-bold uppercase text-dark-green/70">
                      Recent Admin Actions
                    </p>
                    <ul className="mt-2 space-y-1 text-xs text-dark-green/75">
                      {(overview?.auditLogs ?? []).slice(0, 5).map((log) => (
                        <li key={log.id}>
                          [{log.action}] {log.entity_type} by{" "}
                          {log.actor_email ?? "admin"}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        {tab === "orders" && <AdminOrdersPanel />}
        {tab === "products" && <AdminProductsPanel />}
        {tab === "catalog" && <AdminCatalogToolsPanel />}
        {tab === "policies" && <AdminPoliciesPanel />}
        {tab === "settings" && (
          <div className="space-y-6">
            <AdminSettingsPanel />
            <AdminCredentialsPanel
              adminEmail={currentAdminEmail}
              onCredentialsUpdated={setCurrentAdminEmail}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-beige-border bg-card-white p-5 shadow-xs">
      <p className="text-xs font-semibold uppercase tracking-wider text-dark-green/65">
        {label}
      </p>
      <p
        className={`mt-2 font-serif text-2xl font-bold ${
          highlight ? "text-muted-gold-dark" : "text-dark-green"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
