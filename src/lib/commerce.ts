import type { AdminRole, DeliveryZone } from '../types';

export interface PricingInput {
  regularUnitPrice: number;
  saleUnitPrice: number | null;
  quantity: number;
  deliveryZone: DeliveryZone;
  dhakaCharge: number;
  outsideDhakaCharge: number;
  freeDeliveryThreshold: number;
  minOrderAmount: number;
}

export interface PricingBreakdown {
  effectiveUnitPrice: number;
  regularSubtotal: number;
  subtotal: number;
  discount: number;
  deliveryCharge: number;
  totalAmount: number;
  freeDeliveryApplied: boolean;
  meetsMinOrder: boolean;
}

export function calculateOrderPricing(input: PricingInput): PricingBreakdown {
  const qty = Math.max(1, Math.floor(Number(input.quantity) || 1));
  const regularUnit = Math.max(0, Math.round(Number(input.regularUnitPrice) || 0));
  const hasValidSale =
    input.saleUnitPrice !== null &&
    input.saleUnitPrice !== undefined &&
    Number(input.saleUnitPrice) > 0 &&
    Number(input.saleUnitPrice) < regularUnit;

  const effectiveUnitPrice = hasValidSale
    ? Math.round(Number(input.saleUnitPrice))
    : regularUnit;

  const regularSubtotal = regularUnit * qty;
  const subtotal = effectiveUnitPrice * qty;
  const discount = Math.max(0, regularSubtotal - subtotal);

  const baseDelivery =
    input.deliveryZone === 'inside_dhaka'
      ? Math.max(0, Math.round(Number(input.dhakaCharge) || 0))
      : Math.max(0, Math.round(Number(input.outsideDhakaCharge) || 0));

  const threshold = Math.max(0, Math.round(Number(input.freeDeliveryThreshold) || 0));
  const freeDeliveryApplied = threshold > 0 && subtotal >= threshold;
  const deliveryCharge = freeDeliveryApplied ? 0 : baseDelivery;

  const minOrder = Math.max(0, Math.round(Number(input.minOrderAmount) || 0));
  const meetsMinOrder = subtotal >= minOrder;

  return {
    effectiveUnitPrice,
    regularSubtotal,
    subtotal,
    discount,
    deliveryCharge,
    totalAmount: subtotal + deliveryCharge,
    freeDeliveryApplied,
    meetsMinOrder,
  };
}

export interface CheckoutValidationInput {
  customerName: string;
  customerPhone: string;
  district: string;
  thana: string;
  fullAddress: string;
  productId: string;
  variantId?: string;
  quantity: number;
  deliveryZone: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  normalizedPhone: string;
}

export function normalizeBangladeshPhone(raw: string): string {
  const cleaned = String(raw || '').replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+880')) {
    return '0' + cleaned.slice(4);
  }
  if (cleaned.startsWith('880') && cleaned.length === 13) {
    return '0' + cleaned.slice(3);
  }
  return cleaned;
}

export function validateCheckoutPayload(input: CheckoutValidationInput): ValidationResult {
  const errors: Record<string, string> = {};
  const name = String(input.customerName || '').trim();
  const normalizedPhone = normalizeBangladeshPhone(input.customerPhone);
  const district = String(input.district || '').trim();
  const thana = String(input.thana || '').trim();
  const fullAddress = String(input.fullAddress || '').trim();
  const productId = String(input.productId || '').trim();
  const quantity = Number(input.quantity);

  if (name.length < 2) {
    errors.customerName = 'অনুগ্রহ করে আপনার সঠিক নাম লিখুন';
  }
  if (!/^01[3-9]\d{8}$/.test(normalizedPhone)) {
    errors.customerPhone = 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)';
  }
  if (district.length < 2) {
    errors.district = 'জেলার নাম উল্লেখ করুন';
  }
  if (thana.length < 2) {
    errors.thana = 'থানা বা এলাকার নাম লিখুন';
  }
  if (fullAddress.length < 5) {
    errors.fullAddress = 'বিস্তারিত ডেলিভারি ঠিকানা লিখুন';
  }
  if (!productId) {
    errors.productId = 'একটি পণ্য নির্বাচন করুন';
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
    errors.quantity = 'পরিমাণ ১ থেকে ৫০ এর মধ্যে হতে হবে';
  }
  if (input.deliveryZone !== 'inside_dhaka' && input.deliveryZone !== 'outside_dhaka') {
    errors.deliveryZone = 'ডেলিভারি এলাকা নির্বাচন করুন';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalizedPhone,
  };
}

export function generateOrderCode(date: Date = new Date(), randomSuffix?: string): string {
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const suffix =
    randomSuffix ||
    Math.random().toString(36).substring(2, 6).toUpperCase();
  return `RF-${yyyy}${mm}${dd}-${suffix}`;
}

export type AdminPermission =
  | 'view_overview'
  | 'manage_products'
  | 'manage_orders'
  | 'delete_orders'
  | 'view_customers'
  | 'manage_content'
  | 'manage_media'
  | 'manage_settings'
  | 'manage_team'
  | 'transfer_ownership';

const ROLE_PERMISSIONS: Record<AdminRole, Set<AdminPermission>> = {
  OWNER: new Set<AdminPermission>([
    'view_overview',
    'manage_products',
    'manage_orders',
    'delete_orders',
    'view_customers',
    'manage_content',
    'manage_media',
    'manage_settings',
    'manage_team',
    'transfer_ownership',
  ]),
  ADMIN: new Set<AdminPermission>([
    'view_overview',
    'manage_products',
    'manage_orders',
    'delete_orders',
    'view_customers',
    'manage_content',
    'manage_media',
    'manage_settings',
  ]),
  MANAGER: new Set<AdminPermission>([
    'view_overview',
    'manage_orders',
    'view_customers',
  ]),
};

export function canPerformAdminAction(role: AdminRole, action: AdminPermission): boolean {
  return ROLE_PERMISSIONS[role]?.has(action) ?? false;
}

export function formatBDT(amount: number, symbol: string = '৳'): string {
  const safe = Math.round(Number(amount) || 0);
  return `${symbol} ${safe.toLocaleString('en-US')}`;
}

export function slugifyProduct(text: string): string {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return base || `khejur-gur-${Date.now().toString(36)}`;
}
