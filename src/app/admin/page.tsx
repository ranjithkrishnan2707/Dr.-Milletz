import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Database, FileSpreadsheet, Lock, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { isMongoConfigured } from "@/lib/mongodb/config";
import { isAdminClientConfigured } from "@/lib/mongodb/admin";
import { requireAdmin } from "@/lib/security/admin-auth";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { getCategories } from "@/lib/db/catalog";

export const instant = false;

async function AdminContent() {
  await connection();
  const publicReady = isMongoConfigured();
  const adminReady = isAdminClientConfigured();

  if (!publicReady || !adminReady) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-beige-border bg-card-white p-8 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-natural-beige text-deep-green">
              <Database className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-gold-dark">
                Database Setup Required
              </p>
              <h1 className="font-serif text-2xl font-bold text-dark-green">
                Connect MongoDB to Unlock Admin Dashboard
              </h1>
            </div>
          </div>

          <ol className="mt-6 list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-dark-green/85">
            <li>
              Copy <code className="font-mono">.env.example</code> to{" "}
              <code className="font-mono">.env.local</code> and add{" "}
              <code className="font-mono">MONGODB_URI</code>,{" "}
              <code className="font-mono">MONGODB_DB</code>, and{" "}
              <code className="font-mono">ADMIN_SESSION_SECRET</code>.
            </li>
            <li>
              Restart the app after saving <code className="font-mono">.env.local</code>.
            </li>
            <li>
              Set <code className="font-mono">TEMP_ADMIN_EMAIL</code> and{" "}
              <code className="font-mono">TEMP_ADMIN_PASSWORD</code> locally.
            </li>
          </ol>

          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="/api/export/excel"
              className="inline-flex items-center gap-2 rounded-full bg-deep-green px-5 py-2.5 text-sm font-semibold text-warm-ivory hover:bg-deep-green-hover"
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span>Download Sample Catalog (.xlsx)</span>
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-full border border-beige-border bg-warm-ivory px-5 py-2.5 text-sm font-semibold text-dark-green"
            >
              <Lock className="h-4 w-4" />
              <span>Admin Sign In</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-beige-border bg-card-white px-5 py-2.5 text-sm font-semibold text-dark-green"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Back to Storefront</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const admin = await requireAdmin();
  if (!admin) {
    redirect("/login");
  }

  return <AdminDashboardClient adminEmail={admin.email} />;
}

export default async function AdminPage() {
  const { categories } = await getCategories();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader categories={categories} />
      <main className="flex-1 bg-warm-ivory">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-dark-green/70">
              Verifying admin session...
            </div>
          }
        >
          <AdminContent />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
