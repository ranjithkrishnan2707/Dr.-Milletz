"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CartItem } from "@/types/ecommerce";

interface CartContextValue {
  items: CartItem[];
  wishlistIds: string[];
  couponCode: string | null;
  couponDiscountInr: number;
  isDrawerOpen: boolean;
  itemCount: number;
  subtotalInr: number;
  shippingInr: number;
  finalTotalInr: number;
  freeShippingThreshold: number;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  updateQuantity: (key: string, quantity: number) => void;
  replaceVariant: (oldKey: string, nextItem: Omit<CartItem, "quantity">) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  setCoupon: (code: string | null, discountInr: number) => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
}

const CART_STORAGE_KEY = "drmilletz_cart_v1";
const WISHLIST_STORAGE_KEY = "drmilletz_wishlist_v1";

const CartContext = createContext<CartContextValue | null>(null);

interface CartProviderProps {
  children: ReactNode;
  freeShippingThreshold?: number;
  flatShippingFee?: number;
}

export function CartProvider({
  children,
  freeShippingThreshold = 499,
  flatShippingFee = 49,
}: CartProviderProps) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [couponDiscountInr, setCouponDiscountInr] = useState(0);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
      const savedWishlist = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (savedWishlist) {
        const parsedW = JSON.parse(savedWishlist);
        if (Array.isArray(parsedW)) {
          setWishlistIds(parsedW);
        }
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore quota errors
    }
  }, [items, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore quota errors
    }
  }, [wishlistIds, hydrated]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback(
    (item: Omit<CartItem, "quantity">, quantity = 1) => {
      setItems((prev) => {
        const existing = prev.find((i) => i.key === item.key);
        if (existing) {
          return prev.map((i) =>
            i.key === item.key
              ? {
                  ...i,
                  quantity: Math.min(i.maxStock || 99, i.quantity + quantity),
                }
              : i
          );
        }
        return [
          ...prev,
          {
            ...item,
            quantity: Math.min(item.maxStock || 99, Math.max(1, quantity)),
          },
        ];
      });
      setIsDrawerOpen(true);
    },
    []
  );

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((i) => i.key !== key);
      }
      return prev.map((i) =>
        i.key === key
          ? { ...i, quantity: Math.min(i.maxStock || 99, quantity) }
          : i
      );
    });
  }, []);

  const replaceVariant = useCallback(
    (oldKey: string, nextItem: Omit<CartItem, "quantity">) => {
      setItems((prev) => {
        const current = prev.find((i) => i.key === oldKey);
        if (!current) return prev;
        const withoutOld = prev.filter((i) => i.key !== oldKey);
        const target = withoutOld.find((i) => i.key === nextItem.key);
        if (target) {
          return withoutOld.map((i) =>
            i.key === nextItem.key
              ? {
                  ...i,
                  quantity: Math.min(
                    nextItem.maxStock || 99,
                    i.quantity + current.quantity
                  ),
                }
              : i
          );
        }
        return [
          ...withoutOld,
          {
            ...nextItem,
            quantity: Math.min(nextItem.maxStock || 99, current.quantity),
          },
        ];
      });
    },
    []
  );

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setCouponCode(null);
    setCouponDiscountInr(0);
  }, []);

  const setCoupon = useCallback((code: string | null, discountInr: number) => {
    setCouponCode(code);
    setCouponDiscountInr(discountInr);
  }, []);

  const toggleWishlist = useCallback((productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotalInr = useMemo(
    () =>
      Math.round(
        items.reduce(
          (sum, item) => sum + item.unitPriceInr * item.quantity,
          0
        ) * 100
      ) / 100,
    [items]
  );

  const effectiveDiscount = useMemo(
    () => Math.min(subtotalInr, couponDiscountInr),
    [subtotalInr, couponDiscountInr]
  );

  const netAfterDiscount = Math.max(0, subtotalInr - effectiveDiscount);
  const shippingInr =
    items.length === 0
      ? 0
      : netAfterDiscount >= freeShippingThreshold
      ? 0
      : flatShippingFee;

  const finalTotalInr =
    Math.round((netAfterDiscount + shippingInr) * 100) / 100;

  return (
    <CartContext.Provider
      value={{
        items,
        wishlistIds,
        couponCode,
        couponDiscountInr: effectiveDiscount,
        isDrawerOpen,
        itemCount,
        subtotalInr,
        shippingInr,
        finalTotalInr,
        freeShippingThreshold,
        openDrawer,
        closeDrawer,
        addItem,
        updateQuantity,
        replaceVariant,
        removeItem,
        clearCart,
        setCoupon,
        toggleWishlist,
        isWishlisted,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
