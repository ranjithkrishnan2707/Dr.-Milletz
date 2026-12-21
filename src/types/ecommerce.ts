export type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "Processing"
  | "Packed"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export const ORDER_STATUSES: readonly OrderStatus[] = [
  "Pending",
  "Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
] as const;

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  weight_label: string;
  sku_suffix: string;
  original_price_inr: number;
  discounted_price_inr: number;
  stock_qty: number;
  is_default: boolean;
  sort_order: number;
}

export interface NutritionalItem {
  nutrient: string;
  value: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  category_id: string | null;
  category?: Category | null;
  short_description: string;
  description: string;
  ingredients: string;
  preparation_instructions: string;
  storage_instructions: string;
  nutritional_info: NutritionalItem[];
  benefits: string[];
  images: string[];
  is_featured: boolean;
  is_best_seller: boolean;
  is_new_arrival: boolean;
  is_health_mix: boolean;
  is_active: boolean;
  avg_rating: number;
  review_count: number;
  variants: ProductVariant[];
  created_at: string;
}

export interface ComboItem {
  id: string;
  combo_id: string;
  product_id: string;
  variant_id: string;
  quantity: number;
  product_name?: string;
  weight_label?: string;
  stock_qty?: number;
}

export interface Combo {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string | null;
  original_price_inr: number;
  combo_price_inr: number;
  is_featured: boolean;
  is_active: boolean;
  items: ComboItem[];
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  badge_text: string | null;
  cta_label: string;
  cta_href: string;
  image_url: string | null;
  placement: "hero" | "promo";
  sort_order: number;
  is_active: boolean;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_inr: number;
  max_discount_inr: number | null;
  usage_limit: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
}

export interface Review {
  id: string;
  product_id: string;
  product_name?: string;
  customer_name: string;
  rating: number;
  title: string;
  comment: string;
  is_verified_purchase: boolean;
  is_featured_testimonial: boolean;
  is_approved: boolean;
  created_at: string;
}

export interface WhyChooseUsItem {
  title: string;
  description: string;
}

export interface IngredientQualityItem {
  title: string;
  detail: string;
}

export interface AboutBrandContent {
  headline?: string;
  story?: string;
  promise?: string;
  image_url?: string;
}

export interface PolicyDocument {
  title: string;
  subtitle: string;
  sections: { heading: string; body: string }[];
}

export type PolicySlug =
  | "shipping"
  | "privacy"
  | "terms"
  | "cancellation"
  | "refund";

export type PolicyDocuments = Record<PolicySlug, PolicyDocument>;

export interface SiteSettings {
  id: string;
  brand_name: string;
  tagline: string;
  announcement_text: string;
  announcement_active: boolean;
  free_shipping_threshold_inr: number;
  flat_shipping_fee_inr: number;
  contact_email: string;
  contact_phone: string;
  whatsapp_number: string;
  business_address: string;
  instagram_url: string;
  youtube_url: string;
  facebook_url: string;
  why_choose_us: WhyChooseUsItem[];
  ingredients_quality: IngredientQualityItem[];
  about_brand: AboutBrandContent;
  policy_documents: PolicyDocuments;
}

export interface OrderItem {
  id: string;
  order_id: string;
  item_type: "product" | "combo";
  product_id: string | null;
  variant_id: string | null;
  combo_id: string | null;
  item_name: string;
  weight_label: string;
  unit_price_inr: number;
  quantity: number;
  line_total_inr: number;
}

export interface Order {
  id: string;
  order_number: string;
  tracking_number?: string | null;
  customer_name: string;
  customer_mobile: string;
  customer_email: string;
  address_line: string;
  house_flat: string;
  street: string;
  area: string;
  city: string;
  district: string;
  state: string;
  pin_code: string;
  latitude: number | null;
  longitude: number | null;
  order_notes: string | null;
  coupon_code: string | null;
  subtotal_inr: number;
  discount_inr: number;
  shipping_inr: number;
  total_inr: number;
  payment_method: string;
  payment_status: string;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  status: OrderStatus;
  excel_sync_status: "pending" | "synced" | "failed";
  items?: OrderItem[];
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  key: string;
  itemType: "product" | "combo";
  productId?: string;
  variantId?: string;
  comboId?: string;
  slug: string;
  name: string;
  weightLabel: string;
  imageUrl: string;
  originalPriceInr: number;
  unitPriceInr: number;
  maxStock: number;
  quantity: number;
}

export interface SyncJob {
  id: string;
  job_type: "excel_sync" | "google_sheets_sync";
  entity_type: string;
  entity_id: string | null;
  status: "pending" | "completed" | "failed";
  attempts: number;
  max_attempts: number;
  last_error: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface AuditLog {
  id: string;
  actor_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}
