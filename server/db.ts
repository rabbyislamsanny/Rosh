import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AdminRole,
  AdminUser,
  Category,
  Customer,
  DeliveryZone,
  FaqItem,
  MediaAsset,
  NotificationSettings,
  Order,
  OrderItem,
  OrderStatus,
  OrderStatusHistoryEntry,
  OverviewMetrics,
  OwnershipTransferLog,
  Product,
  ProductVariant,
  StorefrontPayload,
  Testimonial,
  WebsiteSettings,
} from '../src/types';
import {
  calculateOrderPricing,
  generateOrderCode,
  slugifyProduct,
  validateCheckoutPayload,
} from '../src/lib/commerce';
import {
  DANADAR_IMAGE,
  HERO_IMAGE,
  JHOLA_IMAGE,
  NOLEN_IMAGE,
  PATALI_IMAGE,
  SEED_CATEGORIES,
  SEED_FAQS,
  SEED_PRODUCTS,
  SEED_TESTIMONIALS,
  SEED_WEBSITE_SETTINGS,
  STORY_IMAGE,
} from './seed';
import { hashPassword } from './auth';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_FILE = path.resolve(DATA_DIR, 'rosh-factory.sqlite');

export function getUploadsDir(): string {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  return UPLOADS_DIR;
}

function getSupabaseAdminClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

let sqliteInstance: DatabaseSync | null = null;

function getSqlite(): DatabaseSync {
  if (sqliteInstance) return sqliteInstance;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const db = new DatabaseSync(DB_FILE);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');
  sqliteInstance = db;
  initSqliteSchemaAndSeed(db);
  return db;
}

function initSqliteSchemaAndSeed(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      avatar_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      email TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('OWNER', 'ADMIN', 'MANAGER')),
      password_hash TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      last_login_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name_bn TEXT NOT NULL,
      name_en TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      display_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
      name_bn TEXT NOT NULL,
      name_en TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      short_description TEXT NOT NULL DEFAULT '',
      full_description TEXT NOT NULL DEFAULT '',
      weight_label TEXT NOT NULL DEFAULT '1 kg',
      regular_price INTEGER NOT NULL,
      sale_price INTEGER,
      stock_quantity INTEGER NOT NULL DEFAULT 0,
      is_available INTEGER NOT NULL DEFAULT 1,
      is_featured INTEGER NOT NULL DEFAULT 0,
      display_order INTEGER NOT NULL DEFAULT 0,
      images_json TEXT NOT NULL DEFAULT '[]',
      seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS product_variants (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      weight_grams INTEGER NOT NULL DEFAULT 1000,
      regular_price INTEGER NOT NULL,
      sale_price INTEGER,
      stock_quantity INTEGER NOT NULL DEFAULT 0,
      sku TEXT NOT NULL DEFAULT '',
      is_default INTEGER NOT NULL DEFAULT 0,
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT NOT NULL UNIQUE,
      district TEXT NOT NULL DEFAULT '',
      thana TEXT NOT NULL DEFAULT '',
      full_address TEXT NOT NULL DEFAULT '',
      total_orders INTEGER NOT NULL DEFAULT 0,
      total_spent INTEGER NOT NULL DEFAULT 0,
      last_order_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      order_code TEXT NOT NULL UNIQUE,
      customer_id TEXT REFERENCES customers(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      district TEXT NOT NULL,
      thana TEXT NOT NULL,
      full_address TEXT NOT NULL,
      delivery_zone TEXT NOT NULL CHECK (delivery_zone IN ('inside_dhaka', 'outside_dhaka')),
      subtotal INTEGER NOT NULL,
      discount INTEGER NOT NULL DEFAULT 0,
      delivery_charge INTEGER NOT NULL DEFAULT 0,
      total_amount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled')),
      customer_note TEXT NOT NULL DEFAULT '',
      admin_note TEXT NOT NULL DEFAULT '',
      assigned_admin_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
      client_request_id TEXT UNIQUE,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
      variant_id TEXT REFERENCES product_variants(id) ON DELETE SET NULL,
      product_name TEXT NOT NULL,
      variant_label TEXT NOT NULL,
      unit_price INTEGER NOT NULL,
      regular_unit_price INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      line_total INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_status_history (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      old_status TEXT,
      new_status TEXT NOT NULL,
      changed_by TEXT,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS website_settings (
      id TEXT PRIMARY KEY,
      brand_name_en TEXT NOT NULL,
      brand_name_bn TEXT NOT NULL,
      hero_headline TEXT NOT NULL,
      hero_subtitle TEXT NOT NULL,
      hero_image TEXT NOT NULL,
      hero_primary_cta TEXT NOT NULL,
      hero_secondary_cta TEXT NOT NULL,
      about_title TEXT NOT NULL,
      about_story TEXT NOT NULL,
      about_image TEXT NOT NULL,
      why_choose_title TEXT NOT NULL,
      why_choose_cards_json TEXT NOT NULL,
      process_title TEXT NOT NULL,
      process_subtitle TEXT NOT NULL,
      process_steps_json TEXT NOT NULL,
      footer_description TEXT NOT NULL,
      copyright_text TEXT NOT NULL,
      business_phone TEXT NOT NULL,
      whatsapp_number TEXT NOT NULL,
      facebook_url TEXT NOT NULL,
      instagram_url TEXT NOT NULL,
      business_address TEXT NOT NULL,
      dhaka_delivery_charge INTEGER NOT NULL,
      outside_dhaka_delivery_charge INTEGER NOT NULL,
      free_delivery_threshold INTEGER NOT NULL,
      min_order_amount INTEGER NOT NULL,
      currency_symbol TEXT NOT NULL,
      seo_title TEXT NOT NULL,
      seo_description TEXT NOT NULL,
      seo_keywords TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS testimonials (
      id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      customer_location TEXT NOT NULL DEFAULT '',
      rating INTEGER NOT NULL DEFAULT 5,
      quote TEXT NOT NULL,
      product_name TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS faqs (
      id TEXT PRIMARY KEY,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      display_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notification_settings (
      id TEXT PRIMARY KEY,
      discord_enabled INTEGER NOT NULL DEFAULT 0,
      discord_webhook_url TEXT NOT NULL DEFAULT '',
      notify_on_new_order INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ownership_transfer_logs (
      id TEXT PRIMARY KEY,
      previous_owner_id TEXT,
      previous_owner_email TEXT NOT NULL,
      new_owner_id TEXT,
      new_owner_email TEXT NOT NULL,
      previous_owner_action TEXT NOT NULL CHECK (previous_owner_action IN ('demoted', 'removed')),
      note TEXT NOT NULL DEFAULT '',
      transferred_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      url TEXT NOT NULL UNIQUE,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      mime_type TEXT NOT NULL DEFAULT 'image/jpeg',
      source TEXT NOT NULL DEFAULT 'local',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
    CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);
    CREATE INDEX IF NOT EXISTS idx_orders_code ON orders(order_code);
    CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(customer_phone);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);
  `);

  const now = new Date().toISOString();
  const ownerEmail = (process.env.INITIAL_ADMIN_EMAIL?.trim() || 'mdrabbyislamsanny1@gmail.com').toLowerCase();

  // Ensure initial Owner record exists if no OWNER exists at all
  const existingOwner = db
    .prepare(`SELECT id FROM admin_users WHERE role = 'OWNER' LIMIT 1`)
    .get() as { id: string } | undefined;

  if (!existingOwner) {
    const profileId = 'prof-owner-initial';
    const adminId = 'admin-owner-initial';
    const envPass = process.env.INITIAL_ADMIN_PASSWORD?.trim();
    const initialHash = envPass ? hashPassword(envPass) : null;

    db.prepare(
      `INSERT OR IGNORE INTO profiles (id, email, display_name, avatar_url, created_at, updated_at)
       VALUES (?, ?, ?, '', ?, ?)`
    ).run(profileId, ownerEmail, 'Rosh Factory Owner', now, now);

    db.prepare(
      `INSERT OR IGNORE INTO admin_users (id, profile_id, email, display_name, role, password_hash, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'OWNER', ?, 1, ?, ?)`
    ).run(adminId, profileId, ownerEmail, 'Rosh Factory Owner', initialHash, now, now);
  }

  // Seed categories if empty
  const catCount = (db.prepare(`SELECT COUNT(*) as c FROM categories`).get() as { c: number }).c;
  if (catCount === 0) {
    const insertCat = db.prepare(
      `INSERT INTO categories (id, name_bn, name_en, slug, description, display_order, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`
    );
    for (const c of SEED_CATEGORIES) {
      insertCat.run(c.id, c.name_bn, c.name_en, c.slug, c.description, c.display_order, now, now);
    }
  }

  // Seed products & variants if empty
  const prodCount = (db.prepare(`SELECT COUNT(*) as c FROM products`).get() as { c: number }).c;
  if (prodCount === 0) {
    const insertProd = db.prepare(
      `INSERT INTO products (
        id, category_id, name_bn, name_en, slug, short_description, full_description,
        weight_label, regular_price, sale_price, stock_quantity, is_available, is_featured,
        display_order, images_json, seo_title, seo_description, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertVar = db.prepare(
      `INSERT INTO product_variants (
        id, product_id, label, weight_grams, regular_price, sale_price,
        stock_quantity, sku, is_default, display_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const p of SEED_PRODUCTS) {
      insertProd.run(
        p.id,
        p.category_id,
        p.name_bn,
        p.name_en,
        p.slug,
        p.short_description,
        p.full_description,
        p.weight_label,
        p.regular_price,
        p.sale_price,
        p.stock_quantity,
        p.is_available ? 1 : 0,
        p.is_featured ? 1 : 0,
        p.display_order,
        JSON.stringify(p.images),
        p.seo_title,
        p.seo_description,
        now,
        now
      );
      for (const v of p.variants) {
        insertVar.run(
          v.id,
          p.id,
          v.label,
          v.weight_grams,
          v.regular_price,
          v.sale_price,
          v.stock_quantity,
          v.sku,
          v.is_default ? 1 : 0,
          v.display_order,
          now,
          now
        );
      }
    }
  }

  // Seed website settings if empty
  const settingsRow = db.prepare(`SELECT id FROM website_settings WHERE id = 'default'`).get();
  if (!settingsRow) {
    const s = SEED_WEBSITE_SETTINGS;
    db.prepare(
      `INSERT INTO website_settings (
        id, brand_name_en, brand_name_bn, hero_headline, hero_subtitle, hero_image,
        hero_primary_cta, hero_secondary_cta, about_title, about_story, about_image,
        why_choose_title, why_choose_cards_json, process_title, process_subtitle,
        process_steps_json, footer_description, copyright_text, business_phone,
        whatsapp_number, facebook_url, instagram_url, business_address,
        dhaka_delivery_charge, outside_dhaka_delivery_charge, free_delivery_threshold,
        min_order_amount, currency_symbol, seo_title, seo_description, seo_keywords, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      s.id,
      s.brand_name_en,
      s.brand_name_bn,
      s.hero_headline,
      s.hero_subtitle,
      s.hero_image,
      s.hero_primary_cta,
      s.hero_secondary_cta,
      s.about_title,
      s.about_story,
      s.about_image,
      s.why_choose_title,
      JSON.stringify(s.why_choose_cards),
      s.process_title,
      s.process_subtitle,
      JSON.stringify(s.process_steps),
      s.footer_description,
      s.copyright_text,
      s.business_phone,
      s.whatsapp_number,
      s.facebook_url,
      s.instagram_url,
      s.business_address,
      s.dhaka_delivery_charge,
      s.outside_dhaka_delivery_charge,
      s.free_delivery_threshold,
      s.min_order_amount,
      s.currency_symbol,
      s.seo_title,
      s.seo_description,
      s.seo_keywords,
      now
    );
  }

  // Seed testimonials
  const revCount = (db.prepare(`SELECT COUNT(*) as c FROM testimonials`).get() as { c: number }).c;
  if (revCount === 0) {
    const insertRev = db.prepare(
      `INSERT INTO testimonials (id, customer_name, customer_location, rating, quote, product_name, is_active, display_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const t of SEED_TESTIMONIALS) {
      insertRev.run(
        t.id,
        t.customer_name,
        t.customer_location,
        t.rating,
        t.quote,
        t.product_name,
        t.is_active ? 1 : 0,
        t.display_order,
        now
      );
    }
  }

  // Seed FAQs
  const faqCount = (db.prepare(`SELECT COUNT(*) as c FROM faqs`).get() as { c: number }).c;
  if (faqCount === 0) {
    const insertFaq = db.prepare(
      `INSERT INTO faqs (id, question, answer, display_order, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    for (const f of SEED_FAQS) {
      insertFaq.run(f.id, f.question, f.answer, f.display_order, f.is_active ? 1 : 0, now);
    }
  }

  // Seed notification settings
  const notifRow = db.prepare(`SELECT id FROM notification_settings WHERE id = 'default'`).get();
  if (!notifRow) {
    const envWebhook = process.env.DISCORD_WEBHOOK_URL?.trim() || '';
    db.prepare(
      `INSERT INTO notification_settings (id, discord_enabled, discord_webhook_url, notify_on_new_order, updated_at)
       VALUES ('default', ?, ?, 1, ?)`
    ).run(envWebhook ? 1 : 0, envWebhook, now);
  }

  // Seed media assets metadata for generated brand photos
  const mediaCount = (db.prepare(`SELECT COUNT(*) as c FROM media_assets`).get() as { c: number }).c;
  if (mediaCount === 0) {
    const seededImages = [
      { id: 'media-hero', filename: 'hero_khejur_gur.jpg', url: HERO_IMAGE },
      { id: 'media-story', filename: 'story_sap_collection.jpg', url: STORY_IMAGE },
      { id: 'media-jhola', filename: 'product_jhola_gur.jpg', url: JHOLA_IMAGE },
      { id: 'media-patali', filename: 'product_patali_gur.jpg', url: PATALI_IMAGE },
      { id: 'media-danadar', filename: 'product_danadar_gur.jpg', url: DANADAR_IMAGE },
      { id: 'media-nolen', filename: 'product_nolen_gur.jpg', url: NOLEN_IMAGE },
    ];
    const insertMedia = db.prepare(
      `INSERT OR IGNORE INTO media_assets (id, filename, url, size_bytes, mime_type, source, created_at)
       VALUES (?, ?, ?, 0, 'image/jpeg', 'seeded', ?)`
    );
    for (const m of seededImages) {
      insertMedia.run(m.id, m.filename, m.url, now);
    }
  }
}

function mapProductRow(db: DatabaseSync, row: Record<string, unknown>): Product {
  const variantsRows = db
    .prepare(`SELECT * FROM product_variants WHERE product_id = ? ORDER BY display_order ASC`)
    .all(String(row.id)) as Array<Record<string, unknown>>;

  const variants: ProductVariant[] = variantsRows.map((v) => ({
    id: String(v.id),
    product_id: String(v.product_id),
    label: String(v.label),
    weight_grams: Number(v.weight_grams),
    regular_price: Number(v.regular_price),
    sale_price: v.sale_price !== null && v.sale_price !== undefined ? Number(v.sale_price) : null,
    stock_quantity: Number(v.stock_quantity),
    sku: String(v.sku || ''),
    is_default: Boolean(v.is_default),
    display_order: Number(v.display_order),
  }));

  let images: string[] = [];
  try {
    images = JSON.parse(String(row.images_json || '[]'));
  } catch {
    images = [];
  }

  return {
    id: String(row.id),
    category_id: row.category_id ? String(row.category_id) : null,
    category_name: row.category_name ? String(row.category_name) : undefined,
    name_bn: String(row.name_bn),
    name_en: String(row.name_en),
    slug: String(row.slug),
    short_description: String(row.short_description || ''),
    full_description: String(row.full_description || ''),
    weight_label: String(row.weight_label || '১ কেজি'),
    regular_price: Number(row.regular_price),
    sale_price: row.sale_price !== null && row.sale_price !== undefined ? Number(row.sale_price) : null,
    stock_quantity: Number(row.stock_quantity),
    is_available: Boolean(row.is_available),
    is_featured: Boolean(row.is_featured),
    display_order: Number(row.display_order),
    images,
    seo_title: String(row.seo_title || ''),
    seo_description: String(row.seo_description || ''),
    variants,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function mapSettingsRow(row: Record<string, unknown>): WebsiteSettings {
  let whyCards = [];
  let processSteps = [];
  try {
    whyCards = JSON.parse(String(row.why_choose_cards_json || '[]'));
  } catch {
    whyCards = [];
  }
  try {
    processSteps = JSON.parse(String(row.process_steps_json || '[]'));
  } catch {
    processSteps = [];
  }

  return {
    id: String(row.id),
    brand_name_en: String(row.brand_name_en),
    brand_name_bn: String(row.brand_name_bn),
    hero_headline: String(row.hero_headline),
    hero_subtitle: String(row.hero_subtitle),
    hero_image: String(row.hero_image),
    hero_primary_cta: String(row.hero_primary_cta),
    hero_secondary_cta: String(row.hero_secondary_cta),
    about_title: String(row.about_title),
    about_story: String(row.about_story),
    about_image: String(row.about_image),
    why_choose_title: String(row.why_choose_title),
    why_choose_cards: whyCards,
    process_title: String(row.process_title),
    process_subtitle: String(row.process_subtitle),
    process_steps: processSteps,
    footer_description: String(row.footer_description),
    copyright_text: String(row.copyright_text),
    business_phone: String(row.business_phone),
    whatsapp_number: String(row.whatsapp_number),
    facebook_url: String(row.facebook_url),
    instagram_url: String(row.instagram_url),
    business_address: String(row.business_address),
    dhaka_delivery_charge: Number(row.dhaka_delivery_charge),
    outside_dhaka_delivery_charge: Number(row.outside_dhaka_delivery_charge),
    free_delivery_threshold: Number(row.free_delivery_threshold),
    min_order_amount: Number(row.min_order_amount),
    currency_symbol: String(row.currency_symbol || '৳'),
    seo_title: String(row.seo_title),
    seo_description: String(row.seo_description),
    seo_keywords: String(row.seo_keywords),
    updated_at: String(row.updated_at),
  };
}

function mapOrderRow(db: DatabaseSync, row: Record<string, unknown>, includeHistory = false): Order {
  const itemsRows = db
    .prepare(`SELECT * FROM order_items WHERE order_id = ?`)
    .all(String(row.id)) as Array<Record<string, unknown>>;

  const items: OrderItem[] = itemsRows.map((it) => ({
    id: String(it.id),
    order_id: String(it.order_id),
    product_id: it.product_id ? String(it.product_id) : null,
    variant_id: it.variant_id ? String(it.variant_id) : null,
    product_name: String(it.product_name),
    variant_label: String(it.variant_label),
    unit_price: Number(it.unit_price),
    regular_unit_price: Number(it.regular_unit_price),
    quantity: Number(it.quantity),
    line_total: Number(it.line_total),
  }));

  let history: OrderStatusHistoryEntry[] | undefined;
  if (includeHistory) {
    const hRows = db
      .prepare(`SELECT * FROM order_status_history WHERE order_id = ? ORDER BY created_at DESC`)
      .all(String(row.id)) as Array<Record<string, unknown>>;
    history = hRows.map((h) => ({
      id: String(h.id),
      order_id: String(h.order_id),
      old_status: h.old_status ? String(h.old_status) : null,
      new_status: String(h.new_status) as OrderStatus,
      changed_by: h.changed_by ? String(h.changed_by) : null,
      note: String(h.note || ''),
      created_at: String(h.created_at),
    }));
  }

  return {
    id: String(row.id),
    order_code: String(row.order_code),
    customer_id: row.customer_id ? String(row.customer_id) : null,
    customer_name: String(row.customer_name),
    customer_phone: String(row.customer_phone),
    district: String(row.district),
    thana: String(row.thana),
    full_address: String(row.full_address),
    delivery_zone: String(row.delivery_zone) as DeliveryZone,
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    delivery_charge: Number(row.delivery_charge),
    total_amount: Number(row.total_amount),
    status: String(row.status) as OrderStatus,
    customer_note: String(row.customer_note || ''),
    admin_note: String(row.admin_note || ''),
    assigned_admin_id: row.assigned_admin_id ? String(row.assigned_admin_id) : null,
    client_request_id: row.client_request_id ? String(row.client_request_id) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    items,
    history,
  };
}

// ---------- Repository Public API ----------

export function initDatabase() {
  getSqlite();
}

export async function getStorefrontData(): Promise<StorefrontPayload> {
  const supabase = getSupabaseAdminClient();
  if (supabase) {
    const [settingsRes, catsRes, prodsRes, varsRes, revsRes, faqsRes] = await Promise.all([
      supabase.from('website_settings').select('*').eq('id', 'default').maybeSingle(),
      supabase.from('categories').select('*').eq('is_active', true).order('display_order'),
      supabase.from('products').select('*').eq('is_available', true).order('display_order'),
      supabase.from('product_variants').select('*').order('display_order'),
      supabase.from('testimonials').select('*').eq('is_active', true).order('display_order'),
      supabase.from('faqs').select('*').eq('is_active', true).order('display_order'),
    ]);

    if (settingsRes.data && prodsRes.data) {
      const variantsByProd = new Map<string, ProductVariant[]>();
      for (const v of (varsRes.data || []) as ProductVariant[]) {
        const list = variantsByProd.get(v.product_id) || [];
        list.push(v);
        variantsByProd.set(v.product_id, list);
      }
      const catsMap = new Map<string, string>();
      for (const c of (catsRes.data || []) as Category[]) {
        catsMap.set(c.id, c.name_bn);
      }
      const products: Product[] = (prodsRes.data as Array<Record<string, unknown>>).map((p) => ({
        ...(p as unknown as Product),
        category_name: p.category_id ? catsMap.get(String(p.category_id)) : undefined,
        variants: variantsByProd.get(String(p.id)) || [],
      }));

      return {
        settings: settingsRes.data as WebsiteSettings,
        categories: (catsRes.data || []) as Category[],
        products,
        testimonials: (revsRes.data || []) as Testimonial[],
        faqs: (faqsRes.data || []) as FaqItem[],
      };
    }
  }

  const db = getSqlite();
  const sRow = db.prepare(`SELECT * FROM website_settings WHERE id = 'default'`).get() as Record<string, unknown>;
  const catRows = db.prepare(`SELECT * FROM categories WHERE is_active = 1 ORDER BY display_order ASC`).all() as Array<Record<string, unknown>>;
  const prodRows = db
    .prepare(
      `SELECT p.*, c.name_bn as category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.is_available = 1
       ORDER BY p.display_order ASC`
    )
    .all() as Array<Record<string, unknown>>;
  const revRows = db
    .prepare(`SELECT * FROM testimonials WHERE is_active = 1 ORDER BY display_order ASC`)
    .all() as Array<Record<string, unknown>>;
  const faqRows = db
    .prepare(`SELECT * FROM faqs WHERE is_active = 1 ORDER BY display_order ASC`)
    .all() as Array<Record<string, unknown>>;

  return {
    settings: mapSettingsRow(sRow),
    categories: catRows.map((c) => ({
      id: String(c.id),
      name_bn: String(c.name_bn),
      name_en: String(c.name_en),
      slug: String(c.slug),
      description: String(c.description || ''),
      display_order: Number(c.display_order),
      is_active: Boolean(c.is_active),
      created_at: String(c.created_at),
      updated_at: String(c.updated_at),
    })),
    products: prodRows.map((p) => mapProductRow(db, p)),
    testimonials: revRows.map((t) => ({
      id: String(t.id),
      customer_name: String(t.customer_name),
      customer_location: String(t.customer_location || ''),
      rating: Number(t.rating),
      quote: String(t.quote),
      product_name: String(t.product_name || ''),
      is_active: Boolean(t.is_active),
      display_order: Number(t.display_order),
      created_at: String(t.created_at),
    })),
    faqs: faqRows.map((f) => ({
      id: String(f.id),
      question: String(f.question),
      answer: String(f.answer),
      display_order: Number(f.display_order),
      is_active: Boolean(f.is_active),
      created_at: String(f.created_at),
    })),
  };
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const db = getSqlite();
  const row = db
    .prepare(
      `SELECT p.*, c.name_bn as category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ? LIMIT 1`
    )
    .get(slug) as Record<string, unknown> | undefined;
  return row ? mapProductRow(db, row) : null;
}

export async function getAllProductsAdmin(): Promise<{ products: Product[]; categories: Category[] }> {
  const db = getSqlite();
  const catRows = db.prepare(`SELECT * FROM categories ORDER BY display_order ASC`).all() as Array<Record<string, unknown>>;
  const prodRows = db
    .prepare(
      `SELECT p.*, c.name_bn as category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       ORDER BY p.display_order ASC, p.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  return {
    categories: catRows.map((c) => ({
      id: String(c.id),
      name_bn: String(c.name_bn),
      name_en: String(c.name_en),
      slug: String(c.slug),
      description: String(c.description || ''),
      display_order: Number(c.display_order),
      is_active: Boolean(c.is_active),
      created_at: String(c.created_at),
      updated_at: String(c.updated_at),
    })),
    products: prodRows.map((p) => mapProductRow(db, p)),
  };
}

export interface UpsertProductInput {
  category_id?: string | null;
  name_bn: string;
  name_en: string;
  slug?: string;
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
  seo_title?: string;
  seo_description?: string;
  variants?: Array<{
    id?: string;
    label: string;
    weight_grams: number;
    regular_price: number;
    sale_price: number | null;
    stock_quantity: number;
    sku?: string;
    is_default?: boolean;
    display_order?: number;
  }>;
}

export async function createProductAdmin(input: UpsertProductInput): Promise<Product> {
  const db = getSqlite();
  const now = new Date().toISOString();
  const id = `prod-${crypto.randomUUID().slice(0, 8)}`;
  let slug = (input.slug?.trim() || slugifyProduct(input.name_en || input.name_bn)).toLowerCase();
  const slugConflict = db.prepare(`SELECT id FROM products WHERE slug = ?`).get(slug);
  if (slugConflict) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO products (
        id, category_id, name_bn, name_en, slug, short_description, full_description,
        weight_label, regular_price, sale_price, stock_quantity, is_available, is_featured,
        display_order, images_json, seo_title, seo_description, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      input.category_id || null,
      input.name_bn.trim(),
      input.name_en.trim() || input.name_bn.trim(),
      slug,
      input.short_description || '',
      input.full_description || '',
      input.weight_label || '১ কেজি',
      Math.max(0, Math.round(Number(input.regular_price) || 0)),
      input.sale_price !== null && input.sale_price !== undefined && Number(input.sale_price) > 0
        ? Math.round(Number(input.sale_price))
        : null,
      Math.max(0, Math.round(Number(input.stock_quantity) || 0)),
      input.is_available ? 1 : 0,
      input.is_featured ? 1 : 0,
      Math.round(Number(input.display_order) || 0),
      JSON.stringify(Array.isArray(input.images) ? input.images : []),
      input.seo_title || `${input.name_bn} | Rosh Factory`,
      input.seo_description || input.short_description || '',
      now,
      now
    );

    const variants = Array.isArray(input.variants) && input.variants.length > 0
      ? input.variants
      : [
          {
            label: input.weight_label || '১ কেজি',
            weight_grams: 1000,
            regular_price: input.regular_price,
            sale_price: input.sale_price,
            stock_quantity: input.stock_quantity,
            sku: `RF-${id.slice(-4).toUpperCase()}`,
            is_default: true,
            display_order: 1,
          },
        ];

    const insertVar = db.prepare(
      `INSERT INTO product_variants (
        id, product_id, label, weight_grams, regular_price, sale_price,
        stock_quantity, sku, is_default, display_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    variants.forEach((v, idx) => {
      insertVar.run(
        `var-${crypto.randomUUID().slice(0, 8)}`,
        id,
        v.label.trim(),
        Math.max(1, Math.round(Number(v.weight_grams) || 1000)),
        Math.max(0, Math.round(Number(v.regular_price) || 0)),
        v.sale_price !== null && v.sale_price !== undefined && Number(v.sale_price) > 0
          ? Math.round(Number(v.sale_price))
          : null,
        Math.max(0, Math.round(Number(v.stock_quantity) || 0)),
        v.sku || '',
        v.is_default || idx === 0 ? 1 : 0,
        v.display_order ?? idx + 1,
        now,
        now
      );
    });

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const row = db
    .prepare(`SELECT p.*, c.name_bn as category_name FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ?`)
    .get(id) as Record<string, unknown>;
  return mapProductRow(db, row);
}

export async function updateProductAdmin(id: string, input: UpsertProductInput): Promise<Product | null> {
  const db = getSqlite();
  const existing = db.prepare(`SELECT * FROM products WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
  if (!existing) return null;

  const now = new Date().toISOString();
  const nextSlug = (input.slug?.trim() || String(existing.slug)).toLowerCase();

  db.exec('BEGIN');
  try {
    db.prepare(
      `UPDATE products SET
        category_id = ?, name_bn = ?, name_en = ?, slug = ?, short_description = ?, full_description = ?,
        weight_label = ?, regular_price = ?, sale_price = ?, stock_quantity = ?,
        is_available = ?, is_featured = ?, display_order = ?, images_json = ?,
        seo_title = ?, seo_description = ?, updated_at = ?
      WHERE id = ?`
    ).run(
      input.category_id || null,
      input.name_bn.trim(),
      input.name_en.trim() || input.name_bn.trim(),
      nextSlug,
      input.short_description || '',
      input.full_description || '',
      input.weight_label || '১ কেজি',
      Math.max(0, Math.round(Number(input.regular_price) || 0)),
      input.sale_price !== null && input.sale_price !== undefined && Number(input.sale_price) > 0
        ? Math.round(Number(input.sale_price))
        : null,
      Math.max(0, Math.round(Number(input.stock_quantity) || 0)),
      input.is_available ? 1 : 0,
      input.is_featured ? 1 : 0,
      Math.round(Number(input.display_order) || 0),
      JSON.stringify(Array.isArray(input.images) ? input.images : []),
      input.seo_title || '',
      input.seo_description || '',
      now,
      id
    );

    if (Array.isArray(input.variants)) {
      db.prepare(`DELETE FROM product_variants WHERE product_id = ?`).run(id);
      const insertVar = db.prepare(
        `INSERT INTO product_variants (
          id, product_id, label, weight_grams, regular_price, sale_price,
          stock_quantity, sku, is_default, display_order, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );
      input.variants.forEach((v, idx) => {
        insertVar.run(
          v.id && v.id.startsWith('var-') ? v.id : `var-${crypto.randomUUID().slice(0, 8)}`,
          id,
          v.label.trim(),
          Math.max(1, Math.round(Number(v.weight_grams) || 1000)),
          Math.max(0, Math.round(Number(v.regular_price) || 0)),
          v.sale_price !== null && v.sale_price !== undefined && Number(v.sale_price) > 0
            ? Math.round(Number(v.sale_price))
            : null,
          Math.max(0, Math.round(Number(v.stock_quantity) || 0)),
          v.sku || '',
          v.is_default ? 1 : 0,
          v.display_order ?? idx + 1,
          now,
          now
        );
      });
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const row = db
    .prepare(`SELECT p.*, c.name_bn as category_name FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ?`)
    .get(id) as Record<string, unknown>;
  return mapProductRow(db, row);
}

export async function deleteProductAdmin(id: string): Promise<boolean> {
  const db = getSqlite();
  const res = db.prepare(`DELETE FROM products WHERE id = ?`).run(id);
  return res.changes > 0;
}

export interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  district: string;
  thana: string;
  fullAddress: string;
  productId: string;
  variantId?: string;
  quantity: number;
  deliveryZone: DeliveryZone;
  customerNote?: string;
  clientRequestId?: string;
}

export async function createOrderServerVerified(input: CreateOrderInput): Promise<{
  ok: true;
  order: Order;
  duplicate: boolean;
} | {
  ok: false;
  status: number;
  message: string;
  errors?: Record<string, string>;
}> {
  const validation = validateCheckoutPayload({
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    district: input.district,
    thana: input.thana,
    fullAddress: input.fullAddress,
    productId: input.productId,
    variantId: input.variantId,
    quantity: input.quantity,
    deliveryZone: input.deliveryZone,
  });

  if (!validation.valid) {
    return {
      ok: false,
      status: 400,
      message: 'অনুগ্রহ করে সকল প্রয়োজনীয় তথ্য সঠিকভাবে পূরণ করুন।',
      errors: validation.errors,
    };
  }

  const db = getSqlite();

  // Duplicate submission prevention via clientRequestId
  if (input.clientRequestId) {
    const existingDup = db
      .prepare(`SELECT * FROM orders WHERE client_request_id = ? LIMIT 1`)
      .get(input.clientRequestId) as Record<string, unknown> | undefined;
    if (existingDup) {
      return { ok: true, order: mapOrderRow(db, existingDup, true), duplicate: true };
    }
  }

  const productRow = db
    .prepare(`SELECT * FROM products WHERE id = ? LIMIT 1`)
    .get(input.productId) as Record<string, unknown> | undefined;

  if (!productRow || !productRow.is_available) {
    return { ok: false, status: 404, message: 'নির্বাচিত পণ্যটি বর্তমানে পাওয়া যাচ্ছে না।' };
  }

  const product = mapProductRow(db, productRow);
  const selectedVariant =
    product.variants.find((v) => v.id === input.variantId) ||
    product.variants.find((v) => v.is_default) ||
    product.variants[0] ||
    null;

  const availableStock = selectedVariant ? selectedVariant.stock_quantity : product.stock_quantity;
  const qty = Math.floor(Number(input.quantity));
  if (availableStock < qty) {
    return {
      ok: false,
      status: 409,
      message: `দুঃখিত, এই মুহূর্তে পর্যাপ্ত স্টক নেই (উপলব্ধ: ${availableStock})।`,
    };
  }

  const settingsRow = db.prepare(`SELECT * FROM website_settings WHERE id = 'default'`).get() as Record<string, unknown>;
  const settings = mapSettingsRow(settingsRow);

  const regularUnitPrice = selectedVariant ? selectedVariant.regular_price : product.regular_price;
  const saleUnitPrice = selectedVariant ? selectedVariant.sale_price : product.sale_price;

  // Authoritative server-side price calculation (never trusts frontend numbers)
  const pricing = calculateOrderPricing({
    regularUnitPrice,
    saleUnitPrice,
    quantity: qty,
    deliveryZone: input.deliveryZone,
    dhakaCharge: settings.dhaka_delivery_charge,
    outsideDhakaCharge: settings.outside_dhaka_delivery_charge,
    freeDeliveryThreshold: settings.free_delivery_threshold,
    minOrderAmount: settings.min_order_amount,
  });

  if (!pricing.meetsMinOrder) {
    return {
      ok: false,
      status: 400,
      message: `ন্যূনতম অর্ডার পরিমাণ ${settings.currency_symbol} ${settings.min_order_amount} হতে হবে।`,
    };
  }

  const now = new Date().toISOString();
  const orderId = `ord-${crypto.randomUUID().slice(0, 10)}`;
  const orderCode = generateOrderCode(new Date());
  const normalizedPhone = validation.normalizedPhone;

  db.exec('BEGIN');
  try {
    // Decrement stock safely
    if (selectedVariant) {
      db.prepare(
        `UPDATE product_variants SET stock_quantity = MAX(0, stock_quantity - ?), updated_at = ? WHERE id = ?`
      ).run(qty, now, selectedVariant.id);
    }
    db.prepare(
      `UPDATE products SET stock_quantity = MAX(0, stock_quantity - ?), updated_at = ? WHERE id = ?`
    ).run(qty, now, product.id);

    // Upsert customer record
    const existingCust = db
      .prepare(`SELECT * FROM customers WHERE phone = ? LIMIT 1`)
      .get(normalizedPhone) as Record<string, unknown> | undefined;

    let customerId: string;
    if (existingCust) {
      customerId = String(existingCust.id);
      db.prepare(
        `UPDATE customers SET
          name = ?, district = ?, thana = ?, full_address = ?,
          total_orders = total_orders + 1,
          total_spent = total_spent + ?,
          last_order_at = ?, updated_at = ?
        WHERE id = ?`
      ).run(
        input.customerName.trim(),
        input.district.trim(),
        input.thana.trim(),
        input.fullAddress.trim(),
        pricing.totalAmount,
        now,
        now,
        customerId
      );
    } else {
      customerId = `cust-${crypto.randomUUID().slice(0, 10)}`;
      db.prepare(
        `INSERT INTO customers (id, name, phone, district, thana, full_address, total_orders, total_spent, last_order_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)`
      ).run(
        customerId,
        input.customerName.trim(),
        normalizedPhone,
        input.district.trim(),
        input.thana.trim(),
        input.fullAddress.trim(),
        pricing.totalAmount,
        now,
        now,
        now
      );
    }

    db.prepare(
      `INSERT INTO orders (
        id, order_code, customer_id, customer_name, customer_phone,
        district, thana, full_address, delivery_zone,
        subtotal, discount, delivery_charge, total_amount, status,
        customer_note, admin_note, client_request_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, '', ?, ?, ?)`
    ).run(
      orderId,
      orderCode,
      customerId,
      input.customerName.trim(),
      normalizedPhone,
      input.district.trim(),
      input.thana.trim(),
      input.fullAddress.trim(),
      input.deliveryZone,
      pricing.subtotal,
      pricing.discount,
      pricing.deliveryCharge,
      pricing.totalAmount,
      (input.customerNote || '').trim(),
      input.clientRequestId || null,
      now,
      now
    );

    const itemId = `item-${crypto.randomUUID().slice(0, 10)}`;
    db.prepare(
      `INSERT INTO order_items (
        id, order_id, product_id, variant_id, product_name, variant_label,
        unit_price, regular_unit_price, quantity, line_total
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      itemId,
      orderId,
      product.id,
      selectedVariant ? selectedVariant.id : null,
      product.name_bn,
      selectedVariant ? selectedVariant.label : product.weight_label,
      pricing.effectiveUnitPrice,
      regularUnitPrice,
      qty,
      pricing.subtotal
    );

    db.prepare(
      `INSERT INTO order_status_history (id, order_id, old_status, new_status, changed_by, note, created_at)
       VALUES (?, ?, NULL, 'pending', 'customer', 'অর্ডার জমা হয়েছে', ?)`
    ).run(`hist-${crypto.randomUUID().slice(0, 8)}`, orderId, now);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const createdRow = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(orderId) as Record<string, unknown>;
  return { ok: true, order: mapOrderRow(db, createdRow, true), duplicate: false };
}

export async function getOverviewMetrics(): Promise<OverviewMetrics> {
  const db = getSqlite();
  const counts = db
    .prepare(
      `SELECT
        COUNT(*) as totalOrders,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) as totalSales,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendingOrders,
        SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) as confirmedOrders,
        SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) as deliveredOrders,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelledOrders
       FROM orders`
    )
    .get() as Record<string, number>;

  const recentRows = db
    .prepare(`SELECT * FROM orders ORDER BY created_at DESC LIMIT 8`)
    .all() as Array<Record<string, unknown>>;

  const dailyRows = db
    .prepare(
      `SELECT
        substr(created_at, 1, 10) as date,
        COUNT(*) as orders,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) as revenue
       FROM orders
       GROUP BY substr(created_at, 1, 10)
       ORDER BY date DESC
       LIMIT 10`
    )
    .all() as Array<{ date: string; orders: number; revenue: number }>;

  return {
    totalOrders: Number(counts.totalOrders || 0),
    totalSales: Number(counts.totalSales || 0),
    pendingOrders: Number(counts.pendingOrders || 0),
    confirmedOrders: Number(counts.confirmedOrders || 0),
    deliveredOrders: Number(counts.deliveredOrders || 0),
    cancelledOrders: Number(counts.cancelledOrders || 0),
    recentOrders: recentRows.map((r) => mapOrderRow(db, r)),
    dailySales: dailyRows.reverse(),
  };
}

export async function listOrdersAdmin(filters?: {
  search?: string;
  status?: string;
  date?: string;
}): Promise<Order[]> {
  const db = getSqlite();
  const clauses: string[] = [];
  const params: Array<string> = [];

  if (filters?.status && filters.status !== 'all') {
    clauses.push(`status = ?`);
    params.push(filters.status);
  }
  if (filters?.date) {
    clauses.push(`substr(created_at, 1, 10) = ?`);
    params.push(filters.date);
  }
  if (filters?.search && filters.search.trim()) {
    const q = `%${filters.search.trim()}%`;
    clauses.push(`(order_code LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?)`);
    params.push(q, q, q);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM orders ${whereSql} ORDER BY created_at DESC`)
    .all(...params) as Array<Record<string, unknown>>;

  return rows.map((r) => mapOrderRow(db, r, true));
}

export async function updateOrderAdmin(
  id: string,
  patch: {
    status?: OrderStatus;
    customer_name?: string;
    customer_phone?: string;
    district?: string;
    thana?: string;
    full_address?: string;
    delivery_zone?: DeliveryZone;
    admin_note?: string;
    assigned_admin_id?: string | null;
  },
  actorEmail: string
): Promise<Order | null> {
  const db = getSqlite();
  const existing = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
  if (!existing) return null;

  const now = new Date().toISOString();
  const oldStatus = String(existing.status) as OrderStatus;
  const newStatus = patch.status || oldStatus;

  const nextZone = patch.delivery_zone || (String(existing.delivery_zone) as DeliveryZone);
  let nextDeliveryCharge = Number(existing.delivery_charge);
  if (patch.delivery_zone && patch.delivery_zone !== existing.delivery_zone) {
    const settingsRow = db.prepare(`SELECT * FROM website_settings WHERE id = 'default'`).get() as Record<string, unknown>;
    const settings = mapSettingsRow(settingsRow);
    const subtotal = Number(existing.subtotal);
    const free = settings.free_delivery_threshold > 0 && subtotal >= settings.free_delivery_threshold;
    nextDeliveryCharge = free
      ? 0
      : nextZone === 'inside_dhaka'
      ? settings.dhaka_delivery_charge
      : settings.outside_dhaka_delivery_charge;
  }
  const nextTotal = Number(existing.subtotal) + nextDeliveryCharge;

  db.exec('BEGIN');
  try {
    db.prepare(
      `UPDATE orders SET
        status = ?,
        customer_name = ?,
        customer_phone = ?,
        district = ?,
        thana = ?,
        full_address = ?,
        delivery_zone = ?,
        delivery_charge = ?,
        total_amount = ?,
        admin_note = ?,
        assigned_admin_id = ?,
        updated_at = ?
      WHERE id = ?`
    ).run(
      newStatus,
      patch.customer_name ?? String(existing.customer_name),
      patch.customer_phone ?? String(existing.customer_phone),
      patch.district ?? String(existing.district),
      patch.thana ?? String(existing.thana),
      patch.full_address ?? String(existing.full_address),
      nextZone,
      nextDeliveryCharge,
      nextTotal,
      patch.admin_note ?? String(existing.admin_note || ''),
      patch.assigned_admin_id !== undefined ? patch.assigned_admin_id : (existing.assigned_admin_id ? String(existing.assigned_admin_id) : null),
      now,
      id
    );

    if (newStatus !== oldStatus) {
      db.prepare(
        `INSERT INTO order_status_history (id, order_id, old_status, new_status, changed_by, note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(
        `hist-${crypto.randomUUID().slice(0, 8)}`,
        id,
        oldStatus,
        newStatus,
        actorEmail,
        `Status updated from ${oldStatus} to ${newStatus}`,
        now
      );

      // Restore stock if cancelled from non-cancelled status
      if (newStatus === 'cancelled' && oldStatus !== 'cancelled') {
        const items = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`).all(id) as Array<Record<string, unknown>>;
        for (const it of items) {
          const qty = Number(it.quantity);
          if (it.variant_id) {
            db.prepare(`UPDATE product_variants SET stock_quantity = stock_quantity + ? WHERE id = ?`).run(qty, String(it.variant_id));
          }
          if (it.product_id) {
            db.prepare(`UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?`).run(qty, String(it.product_id));
          }
        }
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const updated = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(id) as Record<string, unknown>;
  return mapOrderRow(db, updated, true);
}

export async function deleteOrderAdmin(id: string): Promise<boolean> {
  const db = getSqlite();
  const res = db.prepare(`DELETE FROM orders WHERE id = ?`).run(id);
  return res.changes > 0;
}

export async function listCustomersAdmin(): Promise<Customer[]> {
  const db = getSqlite();
  const rows = db
    .prepare(`SELECT * FROM customers ORDER BY COALESCE(last_order_at, created_at) DESC`)
    .all() as Array<Record<string, unknown>>;

  return rows.map((c) => {
    const orderRows = db
      .prepare(`SELECT * FROM orders WHERE customer_id = ? OR customer_phone = ? ORDER BY created_at DESC`)
      .all(String(c.id), String(c.phone)) as Array<Record<string, unknown>>;

    return {
      id: String(c.id),
      name: String(c.name),
      phone: String(c.phone),
      district: String(c.district || ''),
      thana: String(c.thana || ''),
      full_address: String(c.full_address || ''),
      total_orders: Number(c.total_orders || 0),
      total_spent: Number(c.total_spent || 0),
      last_order_at: c.last_order_at ? String(c.last_order_at) : null,
      created_at: String(c.created_at),
      updated_at: String(c.updated_at),
      orders: orderRows.map((o) => mapOrderRow(db, o)),
    };
  });
}

export async function getWebsiteSettingsAdmin(): Promise<WebsiteSettings> {
  const db = getSqlite();
  const row = db.prepare(`SELECT * FROM website_settings WHERE id = 'default'`).get() as Record<string, unknown>;
  return mapSettingsRow(row);
}

export async function updateWebsiteSettingsAdmin(patch: Partial<WebsiteSettings>): Promise<WebsiteSettings> {
  const db = getSqlite();
  const current = await getWebsiteSettingsAdmin();
  const next: WebsiteSettings = {
    ...current,
    ...patch,
    id: 'default',
    updated_at: new Date().toISOString(),
  };

  db.prepare(
    `UPDATE website_settings SET
      brand_name_en = ?, brand_name_bn = ?,
      hero_headline = ?, hero_subtitle = ?, hero_image = ?,
      hero_primary_cta = ?, hero_secondary_cta = ?,
      about_title = ?, about_story = ?, about_image = ?,
      why_choose_title = ?, why_choose_cards_json = ?,
      process_title = ?, process_subtitle = ?, process_steps_json = ?,
      footer_description = ?, copyright_text = ?,
      business_phone = ?, whatsapp_number = ?, facebook_url = ?, instagram_url = ?, business_address = ?,
      dhaka_delivery_charge = ?, outside_dhaka_delivery_charge = ?, free_delivery_threshold = ?, min_order_amount = ?,
      currency_symbol = ?, seo_title = ?, seo_description = ?, seo_keywords = ?, updated_at = ?
    WHERE id = 'default'`
  ).run(
    next.brand_name_en,
    next.brand_name_bn,
    next.hero_headline,
    next.hero_subtitle,
    next.hero_image,
    next.hero_primary_cta,
    next.hero_secondary_cta,
    next.about_title,
    next.about_story,
    next.about_image,
    next.why_choose_title,
    JSON.stringify(next.why_choose_cards),
    next.process_title,
    next.process_subtitle,
    JSON.stringify(next.process_steps),
    next.footer_description,
    next.copyright_text,
    next.business_phone,
    next.whatsapp_number,
    next.facebook_url,
    next.instagram_url,
    next.business_address,
    Math.max(0, Math.round(Number(next.dhaka_delivery_charge) || 0)),
    Math.max(0, Math.round(Number(next.outside_dhaka_delivery_charge) || 0)),
    Math.max(0, Math.round(Number(next.free_delivery_threshold) || 0)),
    Math.max(0, Math.round(Number(next.min_order_amount) || 0)),
    next.currency_symbol || '৳',
    next.seo_title,
    next.seo_description,
    next.seo_keywords,
    next.updated_at
  );

  return next;
}

export async function listTestimonialsAdmin(): Promise<Testimonial[]> {
  const db = getSqlite();
  const rows = db.prepare(`SELECT * FROM testimonials ORDER BY display_order ASC`).all() as Array<Record<string, unknown>>;
  return rows.map((t) => ({
    id: String(t.id),
    customer_name: String(t.customer_name),
    customer_location: String(t.customer_location || ''),
    rating: Number(t.rating),
    quote: String(t.quote),
    product_name: String(t.product_name || ''),
    is_active: Boolean(t.is_active),
    display_order: Number(t.display_order),
    created_at: String(t.created_at),
  }));
}

export async function upsertTestimonialAdmin(input: Omit<Testimonial, 'id' | 'created_at'> & { id?: string }): Promise<Testimonial> {
  const db = getSqlite();
  const now = new Date().toISOString();
  if (input.id) {
    db.prepare(
      `UPDATE testimonials SET customer_name = ?, customer_location = ?, rating = ?, quote = ?, product_name = ?, is_active = ?, display_order = ? WHERE id = ?`
    ).run(
      input.customer_name,
      input.customer_location || '',
      Math.min(5, Math.max(1, Number(input.rating) || 5)),
      input.quote,
      input.product_name || '',
      input.is_active ? 1 : 0,
      Number(input.display_order) || 0,
      input.id
    );
    return { ...input, id: input.id, created_at: now };
  }
  const id = `rev-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(
    `INSERT INTO testimonials (id, customer_name, customer_location, rating, quote, product_name, is_active, display_order, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    input.customer_name,
    input.customer_location || '',
    Math.min(5, Math.max(1, Number(input.rating) || 5)),
    input.quote,
    input.product_name || '',
    input.is_active ? 1 : 0,
    Number(input.display_order) || 0,
    now
  );
  return { ...input, id, created_at: now };
}

export async function deleteTestimonialAdmin(id: string): Promise<boolean> {
  const db = getSqlite();
  return db.prepare(`DELETE FROM testimonials WHERE id = ?`).run(id).changes > 0;
}

export async function listFaqsAdmin(): Promise<FaqItem[]> {
  const db = getSqlite();
  const rows = db.prepare(`SELECT * FROM faqs ORDER BY display_order ASC`).all() as Array<Record<string, unknown>>;
  return rows.map((f) => ({
    id: String(f.id),
    question: String(f.question),
    answer: String(f.answer),
    display_order: Number(f.display_order),
    is_active: Boolean(f.is_active),
    created_at: String(f.created_at),
  }));
}

export async function upsertFaqAdmin(input: Omit<FaqItem, 'id' | 'created_at'> & { id?: string }): Promise<FaqItem> {
  const db = getSqlite();
  const now = new Date().toISOString();
  if (input.id) {
    db.prepare(
      `UPDATE faqs SET question = ?, answer = ?, display_order = ?, is_active = ? WHERE id = ?`
    ).run(input.question, input.answer, Number(input.display_order) || 0, input.is_active ? 1 : 0, input.id);
    return { ...input, id: input.id, created_at: now };
  }
  const id = `faq-${crypto.randomUUID().slice(0, 8)}`;
  db.prepare(
    `INSERT INTO faqs (id, question, answer, display_order, is_active, created_at) VALUES (?, ?, ?, ?, ?, ?)`
  ).run(id, input.question, input.answer, Number(input.display_order) || 0, input.is_active ? 1 : 0, now);
  return { ...input, id, created_at: now };
}

export async function deleteFaqAdmin(id: string): Promise<boolean> {
  const db = getSqlite();
  return db.prepare(`DELETE FROM faqs WHERE id = ?`).run(id).changes > 0;
}

export async function getNotificationSettingsAdmin(): Promise<NotificationSettings> {
  const db = getSqlite();
  const row = db.prepare(`SELECT * FROM notification_settings WHERE id = 'default'`).get() as Record<string, unknown>;
  return {
    id: 'default',
    discord_enabled: Boolean(row.discord_enabled),
    discord_webhook_url: String(row.discord_webhook_url || ''),
    notify_on_new_order: Boolean(row.notify_on_new_order),
    updated_at: String(row.updated_at),
  };
}

export async function updateNotificationSettingsAdmin(patch: {
  discord_enabled: boolean;
  discord_webhook_url: string;
  notify_on_new_order: boolean;
}): Promise<NotificationSettings> {
  const db = getSqlite();
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE notification_settings SET discord_enabled = ?, discord_webhook_url = ?, notify_on_new_order = ?, updated_at = ? WHERE id = 'default'`
  ).run(
    patch.discord_enabled ? 1 : 0,
    patch.discord_webhook_url.trim(),
    patch.notify_on_new_order ? 1 : 0,
    now
  );
  return getNotificationSettingsAdmin();
}

// ---------- Admin Auth & Ownership Repository ----------

export interface InternalAdminRecord extends AdminUser {
  password_hash: string | null;
}

export async function getInitialOwnerRecord(): Promise<InternalAdminRecord | null> {
  const db = getSqlite();
  const row = db
    .prepare(`SELECT * FROM admin_users WHERE role = 'OWNER' AND is_active = 1 LIMIT 1`)
    .get() as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: String(row.id),
    profile_id: String(row.profile_id),
    email: String(row.email),
    display_name: String(row.display_name),
    role: String(row.role) as AdminRole,
    password_hash: row.password_hash ? String(row.password_hash) : null,
    is_active: Boolean(row.is_active),
    last_login_at: row.last_login_at ? String(row.last_login_at) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function needsInitialOwnerClaim(): Promise<{ needsSetup: boolean; ownerEmail: string }> {
  const owner = await getInitialOwnerRecord();
  const envPass = process.env.INITIAL_ADMIN_PASSWORD?.trim();
  if (envPass) {
    return { needsSetup: false, ownerEmail: owner?.email || 'mdrabbyislamsanny1@gmail.com' };
  }
  return {
    needsSetup: Boolean(owner && !owner.password_hash),
    ownerEmail: owner?.email || 'mdrabbyislamsanny1@gmail.com',
  };
}

export async function claimInitialOwnerPassword(passwordHash: string): Promise<boolean> {
  const envPass = process.env.INITIAL_ADMIN_PASSWORD?.trim();
  if (envPass) return false;
  const db = getSqlite();
  const owner = await getInitialOwnerRecord();
  if (!owner || owner.password_hash) {
    return false;
  }
  const now = new Date().toISOString();
  const res = db
    .prepare(`UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ? AND password_hash IS NULL`)
    .run(passwordHash, now, owner.id);
  return res.changes > 0;
}

export async function getAdminByEmail(email: string): Promise<InternalAdminRecord | null> {
  const db = getSqlite();
  const row = db
    .prepare(`SELECT * FROM admin_users WHERE lower(email) = lower(?) LIMIT 1`)
    .get(email.trim()) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: String(row.id),
    profile_id: String(row.profile_id),
    email: String(row.email),
    display_name: String(row.display_name),
    role: String(row.role) as AdminRole,
    password_hash: row.password_hash ? String(row.password_hash) : null,
    is_active: Boolean(row.is_active),
    last_login_at: row.last_login_at ? String(row.last_login_at) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function getAdminById(id: string): Promise<InternalAdminRecord | null> {
  const db = getSqlite();
  const row = db.prepare(`SELECT * FROM admin_users WHERE id = ? LIMIT 1`).get(id) as Record<string, unknown> | undefined;
  if (!row) return null;
  return {
    id: String(row.id),
    profile_id: String(row.profile_id),
    email: String(row.email),
    display_name: String(row.display_name),
    role: String(row.role) as AdminRole,
    password_hash: row.password_hash ? String(row.password_hash) : null,
    is_active: Boolean(row.is_active),
    last_login_at: row.last_login_at ? String(row.last_login_at) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function updateAdminLastLogin(id: string) {
  const db = getSqlite();
  db.prepare(`UPDATE admin_users SET last_login_at = ? WHERE id = ?`).run(new Date().toISOString(), id);
}

export async function updateAdminPassword(id: string, passwordHash: string) {
  const db = getSqlite();
  db.prepare(`UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?`).run(
    passwordHash,
    new Date().toISOString(),
    id
  );
}

export async function updateAdminProfile(id: string, patch: { displayName: string; email: string }): Promise<AdminUser | null> {
  const db = getSqlite();
  const admin = await getAdminById(id);
  if (!admin) return null;
  const now = new Date().toISOString();
  const normalizedEmail = patch.email.trim().toLowerCase();

  db.exec('BEGIN');
  try {
    db.prepare(`UPDATE profiles SET display_name = ?, email = ?, updated_at = ? WHERE id = ?`).run(
      patch.displayName.trim(),
      normalizedEmail,
      now,
      admin.profile_id
    );
    db.prepare(`UPDATE admin_users SET display_name = ?, email = ?, updated_at = ? WHERE id = ?`).run(
      patch.displayName.trim(),
      normalizedEmail,
      now,
      id
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const updated = await getAdminById(id);
  if (!updated) return null;
  const { password_hash: _ph, ...safe } = updated;
  return safe;
}

export async function listTeamMembersAdmin(): Promise<AdminUser[]> {
  const db = getSqlite();
  const rows = db
    .prepare(`SELECT * FROM admin_users ORDER BY CASE role WHEN 'OWNER' THEN 1 WHEN 'ADMIN' THEN 2 ELSE 3 END, created_at ASC`)
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    profile_id: String(r.profile_id),
    email: String(r.email),
    display_name: String(r.display_name),
    role: String(r.role) as AdminRole,
    is_active: Boolean(r.is_active),
    last_login_at: r.last_login_at ? String(r.last_login_at) : null,
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }));
}

export async function createTeamMemberAdmin(input: {
  email: string;
  displayName: string;
  role: 'ADMIN' | 'MANAGER';
  passwordHash: string;
}): Promise<AdminUser> {
  const db = getSqlite();
  const now = new Date().toISOString();
  const email = input.email.trim().toLowerCase();
  const profileId = `prof-${crypto.randomUUID().slice(0, 8)}`;
  const adminId = `admin-${crypto.randomUUID().slice(0, 8)}`;

  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO profiles (id, email, display_name, avatar_url, created_at, updated_at) VALUES (?, ?, ?, '', ?, ?)`
    ).run(profileId, email, input.displayName.trim(), now, now);
    db.prepare(
      `INSERT INTO admin_users (id, profile_id, email, display_name, role, password_hash, is_active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`
    ).run(adminId, profileId, email, input.displayName.trim(), input.role, input.passwordHash, now, now);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const created = await getAdminById(adminId);
  const { password_hash: _ph, ...safe } = created!;
  return safe;
}

export async function updateTeamMemberAdmin(
  id: string,
  patch: { role?: 'ADMIN' | 'MANAGER'; is_active?: boolean }
): Promise<AdminUser | null> {
  const db = getSqlite();
  const existing = await getAdminById(id);
  if (!existing || existing.role === 'OWNER') return null;

  db.prepare(`UPDATE admin_users SET role = ?, is_active = ?, updated_at = ? WHERE id = ?`).run(
    patch.role || existing.role,
    patch.is_active !== undefined ? (patch.is_active ? 1 : 0) : existing.is_active ? 1 : 0,
    new Date().toISOString(),
    id
  );
  const updated = await getAdminById(id);
  if (!updated) return null;
  const { password_hash: _ph, ...safe } = updated;
  return safe;
}

export async function deleteTeamMemberAdmin(id: string): Promise<boolean> {
  const db = getSqlite();
  const existing = await getAdminById(id);
  if (!existing || existing.role === 'OWNER') return false;
  return db.prepare(`DELETE FROM admin_users WHERE id = ?`).run(id).changes > 0;
}

export async function transferOwnershipAdmin(input: {
  currentOwnerId: string;
  targetEmail: string;
  targetDisplayName?: string;
  targetPasswordHash?: string;
  previousOwnerAction: 'demoted' | 'removed';
  note?: string;
}): Promise<{ newOwner: AdminUser; log: OwnershipTransferLog }> {
  const db = getSqlite();
  const currentOwner = await getAdminById(input.currentOwnerId);
  if (!currentOwner || currentOwner.role !== 'OWNER') {
    throw new Error('Only the current Owner can transfer ownership.');
  }

  const targetEmail = input.targetEmail.trim().toLowerCase();
  if (targetEmail === currentOwner.email.toLowerCase()) {
    throw new Error('Target email belongs to the current Owner.');
  }

  const now = new Date().toISOString();
  let targetAdmin = await getAdminByEmail(targetEmail);

  db.exec('BEGIN');
  try {
    let newOwnerId: string;
    if (targetAdmin) {
      newOwnerId = targetAdmin.id;
      db.prepare(`UPDATE admin_users SET role = 'OWNER', is_active = 1, updated_at = ? WHERE id = ?`).run(
        now,
        newOwnerId
      );
    } else {
      if (!input.targetPasswordHash) {
        throw new Error('Password is required when inviting a new Owner.');
      }
      const profileId = `prof-${crypto.randomUUID().slice(0, 8)}`;
      newOwnerId = `admin-${crypto.randomUUID().slice(0, 8)}`;
      db.prepare(
        `INSERT INTO profiles (id, email, display_name, avatar_url, created_at, updated_at) VALUES (?, ?, ?, '', ?, ?)`
      ).run(profileId, targetEmail, input.targetDisplayName?.trim() || 'New Owner', now, now);
      db.prepare(
        `INSERT INTO admin_users (id, profile_id, email, display_name, role, password_hash, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'OWNER', ?, 1, ?, ?)`
      ).run(
        newOwnerId,
        profileId,
        targetEmail,
        input.targetDisplayName?.trim() || 'New Owner',
        input.targetPasswordHash,
        now,
        now
      );
    }

    const logId = `ownlog-${crypto.randomUUID().slice(0, 8)}`;
    db.prepare(
      `INSERT INTO ownership_transfer_logs (
        id, previous_owner_id, previous_owner_email, new_owner_id, new_owner_email,
        previous_owner_action, note, transferred_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      logId,
      input.previousOwnerAction === 'removed' ? null : currentOwner.id,
      currentOwner.email,
      newOwnerId,
      targetEmail,
      input.previousOwnerAction,
      (input.note || '').trim(),
      now
    );

    if (input.previousOwnerAction === 'removed') {
      db.prepare(`DELETE FROM admin_users WHERE id = ?`).run(currentOwner.id);
    } else {
      db.prepare(`UPDATE admin_users SET role = 'ADMIN', updated_at = ? WHERE id = ?`).run(now, currentOwner.id);
    }

    db.exec('COMMIT');

    const newOwnerRec = await getAdminById(newOwnerId);
    const { password_hash: _ph, ...safeOwner } = newOwnerRec!;
    return {
      newOwner: safeOwner,
      log: {
        id: logId,
        previous_owner_id: input.previousOwnerAction === 'removed' ? null : currentOwner.id,
        previous_owner_email: currentOwner.email,
        new_owner_id: newOwnerId,
        new_owner_email: targetEmail,
        previous_owner_action: input.previousOwnerAction,
        note: (input.note || '').trim(),
        transferred_at: now,
      },
    };
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export async function listOwnershipTransferLogsAdmin(): Promise<OwnershipTransferLog[]> {
  const db = getSqlite();
  const rows = db
    .prepare(`SELECT * FROM ownership_transfer_logs ORDER BY transferred_at DESC`)
    .all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    previous_owner_id: r.previous_owner_id ? String(r.previous_owner_id) : null,
    previous_owner_email: String(r.previous_owner_email),
    new_owner_id: r.new_owner_id ? String(r.new_owner_id) : null,
    new_owner_email: String(r.new_owner_email),
    previous_owner_action: String(r.previous_owner_action) as 'demoted' | 'removed',
    note: String(r.note || ''),
    transferred_at: String(r.transferred_at),
  }));
}

// ---------- Media Library Repository ----------

export async function listMediaAssetsAdmin(): Promise<MediaAsset[]> {
  const db = getSqlite();
  const rows = db.prepare(`SELECT * FROM media_assets ORDER BY created_at DESC`).all() as Array<Record<string, unknown>>;
  return rows.map((m) => ({
    id: String(m.id),
    filename: String(m.filename),
    url: String(m.url),
    size_bytes: Number(m.size_bytes || 0),
    mime_type: String(m.mime_type || 'image/jpeg'),
    source: String(m.source) as MediaAsset['source'],
    created_at: String(m.created_at),
  }));
}

export async function saveMediaAssetAdmin(input: {
  originalName: string;
  base64Data: string;
  mimeType: string;
}): Promise<MediaAsset> {
  const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
  const mime = allowedMimes.has(input.mimeType) ? input.mimeType : 'image/jpeg';
  const extMap: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
  };
  const ext = extMap[mime];

  const base64Clean = input.base64Data.replace(/^data:image\/[a-zA-Z0-9+]+;base64,/, '');
  const buffer = Buffer.from(base64Clean, 'base64');
  if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
    throw new Error('ছবির আকার ৫ মেগাবাইটের কম এবং বৈধ হতে হবে।');
  }

  const safeSlug = input.originalName
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .slice(0, 40) || 'gur-image';
  const filename = `${safeSlug}-${Date.now()}${ext}`;
  const now = new Date().toISOString();
  const id = `media-${crypto.randomUUID().slice(0, 8)}`;

  let publicUrl = `/uploads/${filename}`;
  let source: MediaAsset['source'] = 'local';

  const supabase = getSupabaseAdminClient();
  if (supabase) {
    const { error } = await supabase.storage
      .from('product-images')
      .upload(filename, buffer, { contentType: mime, upsert: false });
    if (!error) {
      const { data } = supabase.storage.from('product-images').getPublicUrl(filename);
      publicUrl = data.publicUrl;
      source = 'supabase';
    }
  }

  if (source === 'local') {
    const baseDir = getUploadsDir();
    const targetPath = path.resolve(baseDir, filename);
    if (!targetPath.startsWith(baseDir + path.sep)) {
      throw new Error('Invalid file path');
    }
    fs.writeFileSync(targetPath, buffer);
  }

  const db = getSqlite();
  db.prepare(
    `INSERT INTO media_assets (id, filename, url, size_bytes, mime_type, source, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, filename, publicUrl, buffer.length, mime, source, now);

  return {
    id,
    filename,
    url: publicUrl,
    size_bytes: buffer.length,
    mime_type: mime,
    source,
    created_at: now,
  };
}

export async function deleteMediaAssetAdmin(id: string): Promise<boolean> {
  const db = getSqlite();
  const asset = db.prepare(`SELECT * FROM media_assets WHERE id = ?`).get(id) as Record<string, unknown> | undefined;
  if (!asset) return false;

  if (asset.source === 'local') {
    const baseDir = getUploadsDir();
    const targetPath = path.resolve(baseDir, String(asset.filename));
    if (targetPath.startsWith(baseDir + path.sep) && fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
  } else if (asset.source === 'supabase') {
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      await supabase.storage.from('product-images').remove([String(asset.filename)]);
    }
  }

  return db.prepare(`DELETE FROM media_assets WHERE id = ?`).run(id).changes > 0;
}
