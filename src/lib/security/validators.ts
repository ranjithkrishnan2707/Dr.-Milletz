import { z } from "zod";
import { ORDER_STATUSES } from "@/types/ecommerce";

export const checkoutItemSchema = z.object({
  itemType: z.enum(["product", "combo"]),
  productId: z.string().uuid().optional(),
  variantId: z.string().uuid().optional(),
  comboId: z.string().uuid().optional(),
  quantity: z.number().int().min(1).max(50),
});

export const checkoutOrderSchema = z.object({
  customerName: z.string().trim().min(2, "Full name is required").max(120),
  customerMobile: z
    .string()
    .trim()
    .regex(/^[0-9]{1,15}$/, "Enter a valid phone number using digits only"),
  customerEmail: z
    .union([
      z.literal(""),
      z.string().trim().email("Enter a valid email address").max(160),
    ])
    .optional()
    .default(""),
  country: z.string().trim().min(2, "Country is required").max(100),
  addressLine: z.string().trim().min(4, "Address is required").max(300),
  houseFlat: z.string().trim().max(100).optional().default(""),
  street: z.string().trim().max(150).optional().default(""),
  area: z.string().trim().max(150).optional().default(""),
  city: z.string().trim().min(2, "City is required").max(100),
  district: z.string().trim().min(2, "District is required").max(100),
  taluk: z.string().trim().max(100).optional().default(""),
  state: z.string().trim().min(2, "State is required").max(100),
  pinCode: z
    .string()
    .trim()
    .max(20)
    .optional()
    .default(""),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  orderNotes: z.string().trim().max(500).optional().default(""),
  couponCode: z.string().trim().max(40).optional().nullable(),
  items: z.array(checkoutItemSchema).min(1, "Cart cannot be empty").max(40),
}).superRefine((order, context) => {
  if (
    order.country.toLowerCase() === "india" &&
    !/^[0-9]{10}$/.test(order.customerMobile)
  ) {
    context.addIssue({
      code: "custom",
      message: "Enter a valid 10-digit mobile number",
      path: ["customerMobile"],
    });
  }

  if (order.country.toLowerCase() === "india") {
    if (!/^[0-9]{6}$/.test(order.pinCode)) {
      context.addIssue({
        code: "custom",
        message: "Enter a valid 6-digit PIN code",
        path: ["pinCode"],
      });
    }
    if (!order.area.trim()) {
      context.addIssue({
        code: "custom",
        message: "Select a city or area",
        path: ["area"],
      });
    }
  }
});

export const razorpayVerifySchema = z.object({
  razorpay_order_id: z.string().trim().min(6).max(80),
  razorpay_payment_id: z.string().trim().min(6).max(80),
  razorpay_signature: z.string().trim().min(16).max(256),
});

export const orderTrackSchema = z.object({
  orderNumber: z.string().trim().min(4).max(40),
  mobile: z.string().trim().min(10).max(16),
});

export const signInSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(256),
});

export const adminCredentialUpdateSchema = z.object({
  currentPassword: z.string().min(1).max(256),
  email: z.string().trim().email().max(160),
  newPassword: z.string().min(12).max(128).optional(),
});

export const adminAccountCreateSchema = z.object({
  currentPassword: z.string().min(1).max(256),
  email: z.string().trim().email().max(160),
  password: z.string().min(12).max(128),
});

export const adminAccountDeleteSchema = z.object({
  currentPassword: z.string().min(1).max(256),
  id: z.string().trim().min(1).max(100),
});

export const orderUpdateSchema = z
  .object({
    status: z.enum(ORDER_STATUSES as unknown as [string, ...string[]]).optional(),
    tracking_number: z.string().trim().max(120).optional(),
  })
  .refine(
    (update) =>
      update.status !== undefined || update.tracking_number !== undefined,
    { message: "Provide an order status or tracking number." }
  );

export const productVariantInputSchema = z.object({
  id: z.string().uuid().optional(),
  weight_label: z.string().trim().min(1).max(40),
  sku_suffix: z.string().trim().max(30).optional().default(""),
  original_price_inr: z.number().min(0),
  discounted_price_inr: z.number().min(0),
  stock_qty: z.number().int().min(0),
  is_default: z.boolean().default(false),
  sort_order: z.number().int().min(0).default(0),
});

export const productInputSchema = z.object({
  sku: z.string().trim().min(2).max(60),
  name: z.string().trim().min(2).max(180),
  slug: z.string().trim().min(2).max(180).optional(),
  category_id: z.string().uuid(),
  short_description: z.string().trim().max(500).default(""),
  description: z.string().trim().max(5000).default(""),
  ingredients: z.string().trim().max(2000).default(""),
  preparation_instructions: z.string().trim().max(2000).default(""),
  storage_instructions: z.string().trim().max(1000).default(""),
  nutritional_info: z
    .array(z.object({ nutrient: z.string().trim().min(1), value: z.string().trim().min(1) }))
    .default([]),
  benefits: z.array(z.string().trim().min(1)).default([]),
  images: z.array(z.string().trim().min(1)).default([]),
  is_featured: z.boolean().default(false),
  is_best_seller: z.boolean().default(false),
  is_new_arrival: z.boolean().default(false),
  is_health_mix: z.boolean().default(false),
  is_active: z.boolean().default(true),
  variants: z.array(productVariantInputSchema).min(1, "Add at least one weight variant"),
});

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(400).optional().default(""),
  image_url: z.string().trim().max(500).nullable().optional(),
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const categoryCreateInputSchema = categoryInputSchema.extend({
  image_url: z.string().trim().min(1).max(500),
});

export const couponInputSchema = z.object({
  code: z.string().trim().min(2).max(40),
  description: z.string().trim().max(300).default(""),
  discount_type: z.enum(["percentage", "fixed"]),
  discount_value: z.number().positive(),
  min_order_inr: z.number().min(0).default(0),
  max_discount_inr: z.number().positive().nullable().optional(),
  usage_limit: z.number().int().positive().nullable().optional(),
  expires_at: z.string().datetime().nullable().optional(),
  is_active: z.boolean().default(true),
});

export const comboInputSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(160).optional(),
  description: z.string().trim().max(2000).default(""),
  image_url: z.string().trim().max(500).nullable().optional(),
  original_price_inr: z.number().min(0),
  combo_price_inr: z.number().min(0),
  is_featured: z.boolean().default(true),
  is_active: z.boolean().default(true),
  items: z
    .array(
      z.object({
        product_id: z.string().uuid(),
        variant_id: z.string().uuid(),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1),
});

export const bannerInputSchema = z.object({
  title: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().max(400).default(""),
  badge_text: z.string().trim().max(80).nullable().optional(),
  cta_label: z.string().trim().min(1).max(60).default("Shop Now"),
  cta_href: z.string().trim().min(1).max(200).default("/"),
  image_url: z.string().trim().max(500).nullable().optional(),
  placement: z.enum(["hero", "promo"]).default("hero"),
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const bannerReorderSchema = z.object({
  ids: z.array(z.string().min(1).max(100)).min(1),
});

export const categoryReorderSchema = z.object({
  ids: z.array(z.string().min(1).max(100)).min(1),
});

export const reviewInputSchema = z.object({
  product_id: z.string().uuid(),
  customer_name: z.string().trim().min(2).max(100),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(""),
  comment: z.string().trim().min(5).max(1500),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(160),
});

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  mobile: z.string().trim().max(20).optional().default(""),
  subject: z.string().trim().max(160).optional().default(""),
  message: z.string().trim().min(5).max(3000),
});
