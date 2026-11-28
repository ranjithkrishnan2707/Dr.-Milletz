import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { LoginForm } from "@/components/auth/LoginForm";
import { isMongoConfigured } from "@/lib/mongodb/config";

export default function LoginPage() {
  const mongoConfigured = isMongoConfigured();
  const temporaryEmail = process.env.TEMP_ADMIN_EMAIL?.trim() ?? "";
  const temporaryPassword = process.env.TEMP_ADMIN_PASSWORD?.trim() ?? "";

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex flex-1 items-center justify-center bg-warm-ivory px-4 py-16">
        <div className="w-full max-w-md rounded-2xl border border-beige-border bg-card-white p-8 shadow-sm">
          <div className="flex flex-col items-center text-center">
            <BrandLogo variant="compact" />
            <h1 className="mt-5 font-serif text-2xl font-bold text-dark-green">
              Admin Sign In
            </h1>
            <p className="mt-1 text-xs text-dark-green/70">
              Authenticated via MongoDB session security
            </p>
          </div>

          <LoginForm
            mongoConfigured={mongoConfigured}
            defaultEmail={temporaryEmail}
            defaultPassword={temporaryPassword}
          />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
