"use client";

import { ProductCard } from "@/components/shop/ProductCard";
import { formatCategoryName } from "@/lib/format-category-name";
import type { Category, Product } from "@/types/ecommerce";

interface HomeProductSearchProps {
  categories: Category[];
  products: Product[];
}

export function HomeProductSearch({
  categories,
  products,
}: HomeProductSearchProps) {
  const visibleGroups = categories
    .map((category) => ({
      category,
      products: products.filter(
        (product) => product.category_id === category.id
      ),
    }))
    .filter((group) => group.products.length > 0);

  return (
    <>
      {visibleGroups.map(({ category, products: categoryProducts }, index) => (
        <section
          key={category.id}
          aria-labelledby={`category-${category.slug}-heading`}
          className={`${index % 2 === 0 ? "premium-section" : "bg-[linear-gradient(180deg,#fdfbf6,#f3ecdc)]"} border-b border-beige-border/70 py-10 sm:py-14`}
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 sm:mb-8">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-gold-dark">
                Shop by Category
              </p>
              <h2
                id={`category-${category.slug}-heading`}
                className="mt-1 font-serif text-2xl font-bold text-dark-green sm:text-3xl"
              >
                {formatCategoryName(category.name)}
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3 xl:grid-cols-4">
              {categoryProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      ))}
    </>
  );
}
