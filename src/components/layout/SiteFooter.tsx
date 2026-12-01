import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import type { SiteSettings } from "@/types/ecommerce";

interface SiteFooterProps {
  settings?: SiteSettings;
}

export function SiteFooter({ settings }: SiteFooterProps) {
  const email = settings?.contact_email ?? "sujithranehrudoss@gmail.com";
  const phone = settings?.contact_phone ?? "+91 72007 90247";
  const address = settings?.business_address ?? "Hosur, Tamil Nadu, India";

  return (
    <footer className="mt-auto border-t border-muted-gold/35 bg-dark-forest text-warm-ivory">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center">
              <BrandLogo variant="compact" />
            </Link>
            <p className="text-sm leading-relaxed text-warm-ivory/80">
              {settings?.tagline ?? "Gift From Mother Nature"} — Traditional
              homemade millet mixes, herbal drinks, malts, and masalas crafted
              without preservatives or white sugar.
            </p>
            <div className="space-y-2 text-xs text-warm-ivory/75">
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-muted-gold" />
                <span>{phone}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-muted-gold" />
                <span>{email}</span>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-muted-gold" />
                <span>{address}</span>
              </p>
            </div>
          </div>

          <div>
            <h3 className="font-serif text-base font-bold text-muted-gold">
              Shop Categories
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-warm-ivory/80">
              <li>
                <Link href="/shop" className="hover:text-muted-gold">
                  Shop All Products
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=health-mix"
                  className="hover:text-muted-gold"
                >
                  Health Mix
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=millet-products"
                  className="hover:text-muted-gold"
                >
                  Millet Products
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=malt-products"
                  className="hover:text-muted-gold"
                >
                  Malt Products
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=masala-products"
                  className="hover:text-muted-gold"
                >
                  Masala Products
                </Link>
              </li>
              <li>
                <Link href="/combos" className="hover:text-muted-gold">
                  Combo Offers
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-serif text-base font-bold text-muted-gold">
              Customer Care
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-warm-ivory/80">
              <li>
                <Link href="/track-order" className="hover:text-muted-gold">
                  Track Your Order
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-muted-gold">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-muted-gold">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-muted-gold">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-muted-gold">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-serif text-base font-bold text-muted-gold">
              Policies
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-warm-ivory/80">
              <li>
                <Link
                  href="/policies/shipping"
                  className="hover:text-muted-gold"
                >
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/privacy"
                  className="hover:text-muted-gold"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/policies/terms" className="hover:text-muted-gold">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link
                  href="/policies/cancellation"
                  className="hover:text-muted-gold"
                >
                  Cancellation Policy
                </Link>
              </li>
              <li>
                <Link href="/policies/refund" className="hover:text-muted-gold">
                  Return &amp; Refund Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-warm-ivory/15 pt-6 text-xs text-warm-ivory/65 sm:flex-row">
          <p>© 2026 Dr. Milletz™. All rights reserved.</p>
          <p>
            No Preservatives • No White Sugar • Crafted with Pure Traditional Ingredients
          </p>
        </div>
      </div>
    </footer>
  );
}
