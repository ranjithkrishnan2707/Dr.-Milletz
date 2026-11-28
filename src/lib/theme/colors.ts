export interface BrandColorToken {
  id: string;
  role: string;
  name: string;
  hex: string;
  cssVar: string;
  textHex: string;
  description: string;
}

/**
 * Core color template tokens for the Dr. Milletz storefront and admin UI.
 */
export const BRAND_COLORS: readonly BrandColorToken[] = [
  {
    id: "header",
    role: "Header",
    name: "Deep Forest Green",
    hex: "#1B3B2B",
    cssVar: "--color-deep-forest",
    textHex: "#FAF6EE",
    description: "Primary top navigation bar and brand anchor.",
  },
  {
    id: "hero",
    role: "Hero Section",
    name: "Warm Ivory",
    hex: "#FAF6EE",
    cssVar: "--color-warm-ivory",
    textHex: "#143324",
    description: "Soft organic canvas for the hero showcase.",
  },
  {
    id: "heading",
    role: "Main Heading",
    name: "Dark Green",
    hex: "#143324",
    cssVar: "--color-dark-green",
    textHex: "#FAF6EE",
    description: "High-contrast primary display and section headings.",
  },
  {
    id: "cta",
    role: "Shop Now Button",
    name: "Deep Green / Ivory Text",
    hex: "#1E4D36",
    cssVar: "--color-deep-green",
    textHex: "#FAF6EE",
    description: "Primary action button paired with Warm Ivory label text.",
  },
  {
    id: "card-white",
    role: "Product Cards (Surface)",
    name: "Pure White",
    hex: "#FFFFFF",
    cssVar: "--color-card-white",
    textHex: "#143324",
    description: "Crisp product card body for clean readability.",
  },
  {
    id: "card-beige",
    role: "Product Cards (Accent)",
    name: "Natural Beige",
    hex: "#F2E9D8",
    cssVar: "--color-natural-beige",
    textHex: "#143324",
    description: "Earthy media frames, dividers, and soft card accents.",
  },
  {
    id: "price",
    role: "Price Highlights",
    name: "Muted Gold",
    hex: "#B89242",
    cssVar: "--color-muted-gold",
    textHex: "#FFFFFF",
    description: "Refined metallic accent for prices and featured badges.",
  },
  {
    id: "footer",
    role: "Footer",
    name: "Dark Forest Green",
    hex: "#0F261B",
    cssVar: "--color-dark-forest",
    textHex: "#FAF6EE",
    description: "Grounded bottom band for brand links and legal info.",
  },
] as const;
