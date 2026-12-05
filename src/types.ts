export type AdminRole = 'OWNER' | 'ADMIN' | 'MANAGER';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type DeliveryZone = 'inside_dhaka' | 'outside_dhaka';

export interface Category {
  id: string;
  name_bn: string;
  name_en: string;
  slug: string;
  description: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  label: string;
  weight_grams: number;
  regular_price: number;
  sale_price: number | null;
  stock_quantity: number;
  sku: string;
  is_default: boolean;
  display_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  category_name?: string;
  name_bn: string;
  name_en: string;
  slug: string;
  short_description: string;
  full_description: string;
  weight_label: string;
  regular_price: number;
  sale_price: number | null;
  stock_quantity: number;
  is_available: boolean;
  is_featured: boolean;
  display_order: number;
  images: string[];
  seo_title: string;
  seo_description: string;
  variants: ProductVariant[];
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  variant_label: string;
  unit_price: number;
  regular_unit_price: number;
  quantity: number;
  line_total: number;
}

export interface OrderStatusHistoryEntry {
  id: string;
  order_id: string;
  old_status: string | null;
  new_status: OrderStatus;
  changed_by: string | null;
  note: string;
  created_at: string;
}

export interface Order {
  id: string;
  order_code: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  district: string;
  thana: string;
  full_address: string;
  delivery_zone: DeliveryZone;
  subtotal: number;
  discount: number;
  delivery_charge: number;
  total_amount: number;
  status: OrderStatus;
  customer_note: string;
  admin_note: string;
  assigned_admin_id: string | null;
  client_request_id: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
  history?: OrderStatusHistoryEntry[];
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  district: string;
  thana: string;
  full_address: string;
  total_orders: number;
  total_spent: number;
  last_order_at: string | null;
  created_at: string;
  updated_at: string;
  orders?: Order[];
}

export interface FeatureCardContent {
  title: string;
  description: string;
}

export interface ProcessStepContent {
  step: string;
  title: string;
  description: string;
}

export interface WebsiteSettings {
  id: string;
  brand_name_en: string;
  brand_name_bn: string;
  hero_headline: string;
  hero_subtitle: string;
  hero_image: string;
  hero_primary_cta: string;
  hero_secondary_cta: string;
  about_title: string;
  about_story: string;
  about_image: string;
  why_choose_title: string;
  why_choose_cards: FeatureCardContent[];
  process_title: string;
  process_subtitle: string;
  process_steps: ProcessStepContent[];
  footer_description: string;
  copyright_text: string;
  business_phone: string;
  whatsapp_number: string;
  facebook_url: string;
  instagram_url: string;
  business_address: string;
  dhaka_delivery_charge: number;
  outside_dhaka_delivery_charge: number;
  free_delivery_threshold: number;
  min_order_amount: number;
  currency_symbol: string;
  seo_title: string;
  seo_description: string;
  seo_keywords: string;
  updated_at: string;
}

export interface Testimonial {
  id: string;
  customer_name: string;
  customer_location: string;
  rating: number;
  quote: string;
  product_name: string;
  is_active: boolean;
  display_order: number;
  created_at: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export interface NotificationSettings {
  id: string;
  discord_enabled: boolean;
  discord_webhook_url: string;
  notify_on_new_order: boolean;
  updated_at: string;
}

export interface AdminUser {
  id: string;
  profile_id: string;
  email: string;
  display_name: string;
  role: AdminRole;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface OwnershipTransferLog {
  id: string;
  previous_owner_id: string | null;
  previous_owner_email: string;
  new_owner_id: string | null;
  new_owner_email: string;
  previous_owner_action: 'demoted' | 'removed';
  note: string;
  transferred_at: string;
}

export interface MediaAsset {
  id: string;
  filename: string;
  url: string;
  size_bytes: number;
  mime_type: string;
  source: 'local' | 'supabase' | 'seeded';
  created_at: string;
}

export interface StorefrontPayload {
  settings: WebsiteSettings;
  categories: Category[];
  products: Product[];
  testimonials: Testimonial[];
  faqs: FaqItem[];
}

export interface OverviewMetrics {
  totalOrders: number;
  totalSales: number;
  pendingOrders: number;
  confirmedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  recentOrders: Order[];
  dailySales: Array<{ date: string; orders: number; revenue: number }>;
}
