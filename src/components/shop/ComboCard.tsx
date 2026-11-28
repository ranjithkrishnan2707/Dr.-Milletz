"use client";

import Image from "next/image";
import { PackageCheck, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/providers/CartProvider";
import type { Combo } from "@/types/ecommerce";

interface ComboCardProps {
  combo: Combo;
}

export function ComboCard({ combo }: ComboCardProps) {
  const { addItem } = useCart();

  const discountPercent =
    combo.original_price_inr > combo.combo_price_inr &&
    combo.original_price_inr > 0
      ? Math.round(
          ((combo.original_price_inr - combo.combo_price_inr) /
            combo.original_price_inr) *
            100
        )
      : 0;

  const minStock = combo.items.reduce((min, item) => {
    const available = Math.floor((item.stock_qty ?? 0) / Math.max(1, item.quantity));
    return Math.min(min, available);
  }, 99);

  const inStock = combo.items.length > 0 ? minStock > 0 : true;
  const imageSrc = combo.image_url || "/images/products/paruthi-paal-mix-200g.jpg";

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-beige-border bg-card-white shadow-xs">
      <div className="relative aspect-[16/10] border-b border-beige-border bg-natural-beige">
        <Image
          src={imageSrc}
          alt={combo.name}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className="object-cover"
        />
        {discountPercent > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-muted-gold px-3 py-1 text-xs font-bold text-dark-forest">
            Save {discountPercent}%
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="font-serif text-xl font-bold text-dark-green">
            {combo.name}
          </h3>
          <p className="mt-1.5 text-sm text-dark-green/75">
            {combo.description}
          </p>

          {combo.items.length > 0 && (
            <ul className="mt-3 space-y-1 rounded-xl bg-warm-ivory p-3 text-xs text-dark-green/85">
              {combo.items.map((item) => (
                <li key={item.id} className="flex items-center gap-2">
                  <PackageCheck className="h-3.5 w-3.5 shrink-0 text-deep-green" />
                  <span>
                    {item.quantity} × {item.product_name ?? "Product"}{" "}
                    {item.weight_label ? `(${item.weight_label})` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-5 border-t border-natural-beige pt-4">
          <div className="flex items-baseline justify-between">
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-muted-gold-dark">
                ₹{combo.combo_price_inr.toFixed(0)}
              </span>
              {combo.original_price_inr > combo.combo_price_inr && (
                <span className="text-xs text-dark-green/45 line-through">
                  ₹{combo.original_price_inr.toFixed(0)}
                </span>
              )}
            </div>
            <span className="text-xs font-semibold text-deep-green">
              {inStock ? "Combo Ready" : "Out of Stock"}
            </span>
          </div>

          <button
            type="button"
            disabled={!inStock}
            onClick={() =>
              addItem({
                key: `combo:${combo.id}`,
                itemType: "combo",
                comboId: combo.id,
                slug: "combos",
                name: combo.name,
                weightLabel: "Combo Offer",
                imageUrl: imageSrc,
                originalPriceInr: combo.original_price_inr,
                unitPriceInr: combo.combo_price_inr,
                maxStock: minStock || 10,
              })
            }
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-deep-green px-5 py-2.5 text-xs font-semibold text-warm-ivory hover:bg-deep-green-hover disabled:opacity-50"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>{inStock ? "Add Combo to Cart" : "Out of Stock"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
