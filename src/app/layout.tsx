import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/components/providers/CartProvider";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { FloatingContactActions } from "@/components/layout/FloatingContactActions";
import { getSiteSettings } from "@/lib/db/catalog";

export const instant = false;

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://drmilletz.com"
  ),
  title: {
    default: "Dr. Milletz™ | Pure Homemade Health Mixes & Millet Foods",
    template: "%s | Dr. Milletz™",
  },
  description:
    "Shop pure homemade Indian health mixes, Paruthi Paal Mix, millet products, malts, and traditional masalas from Dr. Milletz — Gift From Mother Nature.",
  openGraph: {
    title: "Dr. Milletz™ | Gift From Mother Nature",
    description:
      "Pure homemade millet mixes, herbal instant drinks, malts, and traditional masalas crafted with zero preservatives.",
    type: "website",
    images: ["/images/dr-milletz-logo.jpg"],
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { settings } = await getSiteSettings();

  return (
    <html
      lang="en"
      className="h-full antialiased"
      data-scroll-behavior="smooth"
    >
      <body className="min-h-full flex flex-col bg-warm-ivory text-dark-green">
        <CartProvider
          freeShippingThreshold={settings.free_shipping_threshold_inr}
          flatShippingFee={settings.flat_shipping_fee_inr}
        >
          {children}
          <CartDrawer />
          <FloatingContactActions settings={settings} />
        </CartProvider>
      </body>
    </html>
  );
}
